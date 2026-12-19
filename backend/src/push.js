import webPush from 'web-push';
import { transaction } from './db.js';
import { safeDiagnostic } from './http.js';

const exactPushHosts = new Set(['fcm.googleapis.com', 'updates.push.services.mozilla.com']);
const pushHostSuffixes = ['.push.apple.com', '.notify.windows.com'];
const oneDay = 86400000;

export function isPushEndpoint(endpoint) {
  let url;
  try { url = new URL(endpoint); } catch { return false; }
  return url.protocol === 'https:' && !url.port && !url.username && !url.password && !url.hash &&
    (exactPushHosts.has(url.hostname) || pushHostSuffixes.some(suffix => url.hostname.endsWith(suffix)));
}

export function createPushSender(vapidDetails) {
  if (!vapidDetails) return null;
  try {
    webPush.setVapidDetails(vapidDetails.subject, vapidDetails.publicKey, vapidDetails.privateKey);
  } catch {
    throw new Error('Invalid PUSH_VAPID_* settings.');
  }
  return (row, ttl) => webPush.sendNotification({
    endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth_secret },
  }, JSON.stringify({
    type: 'timer_completed', sessionId: row.session_id, tag: `timero-${row.session_id}`,
    title: 'Study timer complete', body: 'Open Timero to save or discard your session.',
  }), { vapidDetails, TTL: ttl, timeout: 4000, topic: `timero-${row.session_id}` });
}

export function createWorker(db, sendPush, log) {
  let stopping = false;
  let expiryJob;
  let deliveryJob;
  let expiryTimer;
  let deliveryTimer;

  function warn(error) {
    log.warn({ diagnostic: safeDiagnostic(error) }, 'Timer worker operation failed');
  }

  async function batch(rows, run, width) {
    for (let index = 0; index < rows.length && !stopping; index += width) {
      const results = await Promise.allSettled(rows.slice(index, index + width).map(run));
      for (const result of results) if (result.status === 'rejected') warn(result.reason);
    }
  }

  async function settleDue() {
    const { rows } = await db.query(`
      SELECT member_id FROM timero.running_study_deadlines WHERE expected_end_at <= clock_timestamp()
      ORDER BY expected_end_at, session_id LIMIT 100`);
    await batch(rows, row => db.query('SELECT timero.current_study_session($1)', [row.member_id]), 6);
  }

  async function deliverOne({ session_id: sessionId, subscription_id: subscriptionId }) {
    const key = [sessionId, subscriptionId];
    await transaction(db, async client => {
      const { rows: [lock] } = await client.query(`
        SELECT pg_try_advisory_xact_lock(hashtextextended('timero.push.' || $1::text || '.' || $2::text, 0)) AS held`, key);
      if (!lock.held) return;
      const { rows: [row] } = await client.query(`
        SELECT * FROM timero.pending_completion_notifications
        WHERE session_id = $1 AND subscription_id = $2 AND next_attempt_at <= clock_timestamp()`, key);
      if (!row) return;

      const ttl = Math.min(86400, Math.ceil((row.queued_at.getTime() + oneDay - Date.now()) / 1000));
      let permanent = ttl <= 0 || !isPushEndpoint(row.endpoint);
      if (!permanent) {
        try {
          await sendPush(row, ttl);
        } catch (error) {
          permanent = [400, 404, 410, 413].includes(error.statusCode);
          log.warn({ status: Number.isInteger(error.statusCode) ? error.statusCode : undefined },
            'Push provider rejected a completion notification');
          await client.query('SELECT timero.record_push_failure($1, $2, $3)', [...key, permanent]);
          return;
        }
        await client.query('SELECT timero.mark_completion_delivered($1, $2)', key);
      } else {
        await client.query('SELECT timero.record_push_failure($1, $2, $3)', [...key, permanent]);
      }
    });
  }

  async function deliverDue() {
    if (!sendPush) return;
    const { rows } = await db.query(`
      SELECT session_id, subscription_id FROM timero.pending_completion_notifications
      WHERE next_attempt_at <= clock_timestamp() ORDER BY next_attempt_at, session_id, subscription_id LIMIT 12`);
    await batch(rows, deliverOne, 3);
  }

  function expire() {
    if (!expiryJob) expiryJob = settleDue().catch(warn).finally(() => { expiryJob = null; });
  }

  function deliver() {
    if (!deliveryJob) deliveryJob = deliverDue().catch(warn).finally(() => { deliveryJob = null; });
  }

  return {
    settleDue,
    deliverDue,
    start() {
      expire();
      expiryTimer = setInterval(expire, 1000);
      if (sendPush) {
        deliver();
        deliveryTimer = setInterval(deliver, 2000);
      }
    },
    async stop() {
      stopping = true;
      clearInterval(expiryTimer);
      clearInterval(deliveryTimer);
      await Promise.all([expiryJob, deliveryJob]);
    },
  };
}

import { ECDH } from 'node:crypto';
import { ApiError, dbId, id, object, text } from '../http.js';
import { isPushEndpoint } from '../push.js';

function validSubscriptionKey(key) {
  try {
    ECDH.convertKey(key, 'prime256v1', 'base64url');
    return true;
  } catch {
    return false;
  }
}

export async function pushRoutes(app, { db, config }) {
  app.get('/push/config', () => ({
    enabled: Boolean(config.push), publicKey: config.push?.publicKey ?? null,
  }));

  app.post('/push/subscriptions', { schema: { body: object({
    deviceId: { type: 'string', pattern: '^[A-Za-z0-9_-]{1,128}$' },
    endpoint: text(2048),
    keys: object({
      p256dh: { type: 'string', pattern: '^[A-Za-z0-9_-]{87}$' },
      auth: { type: 'string', pattern: '^[A-Za-z0-9_-]{22}$' },
    }),
  }) } }, async request => {
    if (!config.push) throw new ApiError(503, 'push_unconfigured', 'Web Push is not configured.');
    const { deviceId, endpoint, keys } = request.body;
    if (!isPushEndpoint(endpoint) || !validSubscriptionKey(keys.p256dh)) {
      throw new ApiError(400, 'invalid_subscription', 'Use a subscription from a supported browser push service.');
    }
    const { rows: [row] } = await db.query(
      'SELECT timero.register_push_subscription($1, $2, $3, $4, $5) AS id',
      [request.member.id, deviceId, endpoint, keys.p256dh, keys.auth]);
    return { subscriptionId: row.id };
  });

  app.delete('/push/subscriptions/:subscriptionId', { schema: { params: object({ subscriptionId: id }) } },
    async request => {
      const { rows: [row] } = await db.query('SELECT timero.unregister_push_subscription($1, $2) AS removed',
        [request.member.id, dbId(request.params.subscriptionId)]);
      return row;
    });
}

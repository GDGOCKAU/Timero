import { transaction } from '../db.js';
import { dbId, id, object } from '../http.js';

const sessionParams = object({ sessionId: id });
const actions = ['pause', 'resume', 'end'];

async function snapshot(client, row) {
  const { rows: [timing] } = await client.query(`
    SELECT clock_timestamp() AS server_now, (
      SELECT remaining_ms FROM timero.paused_study_remaining WHERE session_id = $1
    ) AS paused_ms`, [row?.status === 'paused' ? row.id : null]);
  const serverNow = timing.server_now;
  if (!row?.id) return { serverNow, session: null };

  let remainingMs = 0;
  if (row.status === 'running') remainingMs = Math.max(0, row.expected_end_at - serverNow);
  if (row.status === 'paused') remainingMs = Number(timing.paused_ms);
  return { serverNow, session: {
    id: row.id, status: row.status, plannedSeconds: row.planned_seconds, remainingMs,
    startedAt: row.started_at, expectedEndAt: row.expected_end_at, completedAt: row.completed_at,
    elapsedSeconds: row.elapsed_seconds, savedAt: row.saved_at,
    xpAwarded: row.xp_awarded === null ? null : Number(row.xp_awarded),
    coinsAwarded: row.coins_awarded === null ? null : Number(row.coins_awarded),
  } };
}

async function timerResult(db, sql, params) {
  return transaction(db, async client => {
    const { rows: [row] } = await client.query(sql, params);
    return snapshot(client, row);
  });
}

export function currentTimer(db, memberId) {
  return timerResult(db, 'SELECT * FROM timero.current_study_session($1)', [memberId]);
}

export async function timerRoutes(app, { db, events }) {
  app.get('/timer/current', request => currentTimer(db, request.member.id));
  app.post('/timer/start', { schema: { body: object({
    plannedSeconds: { type: 'integer', minimum: 1, maximum: 2147483647 },
  }) } }, request => timerResult(db, 'SELECT * FROM timero.start_study_session($1, $2)',
    [request.member.id, request.body.plannedSeconds]));

  for (const action of actions) {
    app.post(`/timer/:sessionId/${action}`, { schema: { params: sessionParams } }, request =>
      timerResult(db, 'SELECT * FROM timero.change_study_session($1, $2, $3)',
        [request.member.id, dbId(request.params.sessionId), action]));
  }
  app.post('/timer/:sessionId/save', { schema: { params: sessionParams } }, request =>
    timerResult(db, 'SELECT * FROM timero.save_study_session($1, $2)',
      [request.member.id, dbId(request.params.sessionId)]));

  app.post('/timer/:sessionId/discard', { schema: { params: sessionParams } }, async request => {
    const { rows: [row] } = await db.query('SELECT timero.discard_study_session($1, $2) AS discarded',
      [request.member.id, dbId(request.params.sessionId)]);
    return row;
  });

  app.get('/timer/events', { exposeHeadRoute: false }, async (request, reply) =>
    events.stream(request, reply, () => currentTimer(db, request.member.id)));
}

import { transaction } from '../db.js';
import { ApiError, dbId, id, object, publicId, studyDurationSeconds, text } from '../http.js';

const item = { type: 'string', pattern: '^[a-z][a-z0-9-]{0,63}$' };
const plots = ['west', 'east', 'north-west', 'north-east', 'plaza-west', 'plaza-east', 'shop-west', 'shop-east'];
const title = { anyOf: [item, { type: 'null' }] };
const periods = { daily: null, weekly: null, monthly: null, overall: null };
const timerAction = { type: 'string', enum: ['pause', 'resume', 'end', 'save', 'discard'] };
const breakAction = { type: 'string', enum: ['start', 'pause', 'resume'] };
const checkpointAction = { type: 'string', enum: [...breakAction.enum, 'continue'] };
const studyMode = { type: 'string', enum: ['timer', 'pomodoro', 'deep'] };

function session(row) {
  if (!row?.id) return null;
  const status = row.ended_at ? 'saved' : row.finished_at ? 'pending'
    : row.paused_remaining_ms !== null ? 'paused' : 'running';
  const checkpointElapsedMs = Number(row.checkpoint_elapsed_ms ?? 0);
  const plannedMs = row.planned_ms === null ? null : Number(row.planned_ms);
  const checkpointAt = status === 'running' && checkpointElapsedMs
    ? new Date(row.deadline_at.getTime() - (plannedMs - checkpointElapsedMs)) : null;
  const checkpoint = row.checkpoint_paused ? { elapsedMs: checkpointElapsedMs } : null;
  const breakDurationMs = checkpoint ? 300000
    : status === 'pending' && row.frozen_ms === row.planned_ms ? Number(row.break_planned_ms) : 0;
  const rest = breakDurationMs ? {
    status: row.break_completed_at ? 'completed' : row.break_paused_ms !== null ? 'paused'
      : row.break_deadline_at ? 'running' : 'ready',
    durationMs: breakDurationMs, deadlineAt: row.break_deadline_at,
    pausedRemainingMs: Number(row.break_paused_ms),
  } : null;
  return {
    id: row.id, startedAt: row.started_at, endedAt: row.ended_at,
    status, deadlineAt: row.deadline_at, pausedRemainingMs: Number(row.paused_remaining_ms),
    elapsedMs: Number(row.elapsed_ms), points: Number(row.points), mode: row.study_mode,
    plannedMs, break: rest, checkpointAt, checkpoint,
  };
}

async function readItems(db, memberId) {
  const { rows } = await db.query(`
    SELECT item_id, kind, plot_id, equipped FROM timero.study_space_items
    WHERE member_id = $1 ORDER BY item_id`, [memberId]);
  return rows.map(row => ({
    itemId: row.item_id, kind: row.kind, plotId: row.plot_id, equipped: row.equipped,
  }));
}

const totalsSql = `
  WITH local_clock AS (SELECT now() AT TIME ZONE $1 AS local_now),
  ranges AS (
    SELECT v.period, v.begins AT TIME ZONE $1 AS begins
    FROM local_clock CROSS JOIN LATERAL (VALUES
      ('daily', date_trunc('day', local_now)),
      ('weekly', date_trunc('day', local_now) - extract(dow FROM local_now) * interval '1 day'),
      ('monthly', date_trunc('month', local_now)),
      ('overall', '-infinity'::timestamp)
    ) AS v(period, begins)
  ),
  totals AS (
    SELECT r.period, s.member_id, s.department_id, sum(s.elapsed_ms) AS elapsed_ms,
      sum(s.points) AS points, count(DISTINCT s.member_id) AS participants
    FROM ranges AS r JOIN timero.study_space_sessions AS s ON s.ended_at >= r.begins
    GROUP BY r.period, GROUPING SETS ((s.member_id), (s.department_id))
  )
  SELECT t.*, d.code AS department_code
  FROM totals AS t LEFT JOIN timero.departments AS d ON d.id = t.department_id`;

const streakSql = `
  WITH days AS (
    SELECT DISTINCT (ended_at AT TIME ZONE $2)::date AS day
    FROM timero.study_space_sessions WHERE member_id = $1 AND ended_at IS NOT NULL
  ), ordered AS (
    SELECT day, max(day) OVER () AS latest, row_number() OVER (ORDER BY day DESC)::int AS position FROM days
  )
  SELECT count(*)::int AS streak FROM ordered
  WHERE latest >= (now() AT TIME ZONE $2)::date - 1
    AND day = latest - (position - 1)`;

function makeBoards(totals, publicIds) {
  const boards = Object.fromEntries(Object.keys(periods).map(period => [period, { members: [], departments: [] }]));
  for (const row of totals) {
    const numbers = { elapsedMs: Number(row.elapsed_ms), points: Number(row.points) };
    if (row.member_id !== null) {
      boards[row.period].members.push({ publicId: publicIds.get(row.member_id), ...numbers });
    } else {
      boards[row.period].departments.push({
        code: row.department_code, participants: Number(row.participants), ...numbers,
      });
    }
  }
  return boards;
}

async function overview(db, memberId, zone) {
  await db.query('SELECT timero.settle_study_space_timer($1)', [memberId]);
  return transaction(db, async client => {
    const { rows: members } = await client.query(`
      SELECT m.member_id, m.public_id, m.display_name, m.department_code, i.item_id AS title_id
      FROM timero.member_profiles AS m
      LEFT JOIN timero.study_space_items AS i ON i.member_id = m.member_id AND i.equipped`);
    const publicIds = new Map(members.map(row => [row.member_id, row.public_id]));
    const { rows: totals } = await client.query(totalsSql, [zone]);
    const standings = makeBoards(totals, publicIds);
    const ownId = publicIds.get(memberId);
    const lifetime = standings.overall.members.find(row => row.publicId === ownId);
    const today = standings.daily.members.find(row => row.publicId === ownId);
    const { rows: [streak] } = await client.query(streakSql, [memberId, zone]);
    const { rows: [timing] } = await client.query(`
      SELECT clock_timestamp() AS server_now, coalesce(sum(price_paid), 0) AS spent
      FROM timero.study_space_items WHERE member_id = $1`, [memberId]);
    const { rows: [active] } = await client.query(`
      SELECT * FROM timero.study_space_sessions
      WHERE member_id = $1 AND ended_at IS NULL`, [memberId]);
    const items = await readItems(client, memberId);
    return {
      currentMemberId: ownId, serverNow: timing.server_now, active: session(active), items, standings,
      members: members.map(row => ({
        publicId: row.public_id, name: row.display_name, departmentCode: row.department_code, titleId: row.title_id,
      })),
      stats: {
        totalMs: lifetime?.elapsedMs ?? 0, todayMs: today?.elapsedMs ?? 0,
        points: lifetime?.points ?? 0, streak: streak.streak,
        balance: (lifetime?.points ?? 0) - Number(timing.spent),
      },
    };
  }, 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
}

export async function studySpaceRoutes(app, { db }) {
  app.get('/study-space', { schema: { querystring: object({ zone: text(100) }) } }, request => {
    let zone;
    try {
      zone = new Intl.DateTimeFormat('en', { timeZone: request.query.zone }).resolvedOptions().timeZone;
    } catch {
      throw new ApiError(400, 'invalid_zone', 'Choose a valid time zone.');
    }
    return overview(db, request.member.id, zone);
  });

  app.get('/study-space/worlds/:member', { schema: { params: object({ member: publicId }) } }, async request => {
    const { rows: [owner] } = await db.query(`
      SELECT member_id FROM timero.member_profiles WHERE lower(public_id) = lower($1)`, [request.params.member]);
    if (!owner) throw new ApiError(404, 'not_found', 'This world could not be found.');
    return { items: await readItems(db, owner.member_id) };
  });

  app.post('/study-space/timer/start', { schema: {
    body: object({ seconds: studyDurationSeconds, mode: studyMode }, ['seconds']),
  } }, async request => {
    const { seconds, mode = 'timer' } = request.body;
    const { rows: [row] } = await db.query('SELECT * FROM timero.start_study_space_timer($1, $2, $3)',
      [request.member.id, seconds, mode]);
    return session(row);
  });

  app.post('/study-space/timer/:sessionId/break/:action', { schema: {
    params: object({ sessionId: id, action: breakAction }),
  } }, async request => {
    const { sessionId, action } = request.params;
    const { rows: [row] } = await db.query('SELECT * FROM timero.change_study_space_break($1, $2, $3)',
      [request.member.id, dbId(sessionId), action]);
    return session(row);
  });

  app.post('/study-space/timer/:sessionId/checkpoint/:action', { schema: {
    params: object({ sessionId: id, action: checkpointAction }),
    body: object({ elapsedMs: { type: 'integer', minimum: 3600000, multipleOf: 3600000 } }),
  } }, async request => {
    const { sessionId, action } = request.params;
    const { rows: [row] } = await db.query('SELECT * FROM timero.change_study_space_checkpoint($1, $2, $3, $4)',
      [request.member.id, dbId(sessionId), request.body.elapsedMs, action]);
    return session(row);
  });

  app.post('/study-space/timer/:sessionId/continue', { schema: {
    params: object({ sessionId: id }),
  } }, async request => {
    const { rows: [row] } = await db.query('SELECT * FROM timero.continue_study_space_cycle($1, $2)',
      [request.member.id, dbId(request.params.sessionId)]);
    return session(row);
  });
  app.post('/study-space/timer/:sessionId/:action', { schema: {
    params: object({ sessionId: id, action: timerAction }),
  } }, async (request, reply) => {
    const { sessionId, action } = request.params;
    const { rows: [row] } = await db.query('SELECT * FROM timero.change_study_space_timer($1, $2, $3)',
      [request.member.id, dbId(sessionId), action]);
    if (action === 'discard') return reply.code(204).send();
    return session(row);
  });

  app.post('/study-space/purchases', { schema: { body: object({ itemId: item }) } }, async (request, reply) => {
    await db.query('SELECT timero.buy_study_space_item($1, $2)', [request.member.id, request.body.itemId]);
    return reply.code(204).send();
  });
  app.put('/study-space/title', { schema: { body: object({ itemId: title }) } }, async (request, reply) => {
    await db.query('SELECT timero.equip_study_space_title($1, $2)', [request.member.id, request.body.itemId]);
    return reply.code(204).send();
  });
  app.put('/study-space/placements/:itemId', { schema: {
    params: object({ itemId: item }), body: object({ plotId: { type: 'string', enum: plots } }),
  } }, async (request, reply) => {
    await db.query('SELECT timero.place_study_space_item($1, $2, $3)',
      [request.member.id, request.params.itemId, request.body.plotId]);
    return reply.code(204).send();
  });
}

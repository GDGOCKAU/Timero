import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import webPush from 'web-push';
import { buildApp } from '../src/app.js';
import { createPool, transaction } from '../src/db.js';
import { createWorker } from '../src/push.js';

const databaseUrl = process.env.TEST_DATABASE_URL;
const ownerUrl = process.env.TEST_OWNER_DATABASE_URL;
const origin = 'http://localhost:5173';

async function insertPending(owner, gdgId, seconds, startSql = "now() - interval '2 hours'") {
  return transaction(owner, async db => {
    const { rows: [session] } = await db.query(`
      INSERT INTO timero.study_sessions
        (member_id, department_id, status, planned_seconds, started_at, completed_at, elapsed_seconds)
      SELECT id, department_id, 'pending', greatest($2, 3600), start_at, start_at + make_interval(secs => $2), $2
      FROM timero.members CROSS JOIN (SELECT ${startSql} AS start_at) AS start_time
      WHERE gdg_member_id = $1 RETURNING *`, [gdgId, seconds]);
    await db.query(`
      INSERT INTO timero.study_intervals (session_id, started_at, ended_at)
      SELECT id, started_at, completed_at FROM timero.study_sessions WHERE id = $1`, [session.id]);
    return session.id;
  });
}

test('backend API with a disposable PostgreSQL database', {
  skip: !databaseUrl || !ownerUrl ? 'Set TEST_DATABASE_URL and TEST_OWNER_DATABASE_URL' : false,
  timeout: 45000,
}, async t => {
  const prefix = randomUUID().slice(0, 8);
  const owner = createPool(ownerUrl);
  const workerDb = createPool(databaseUrl);
  const directory = new Map();
  const emails = new Map();
  const lookups = [];
  const membershipServer = createServer(async (request, response) => {
    if (request.method !== 'POST' || request.headers.authorization !== 'Bearer directory-fixture') {
      response.writeHead(403).end();
      return;
    }
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const lookup = JSON.parse(Buffer.concat(chunks));
    lookups.push(lookup);
    const matches = lookup.gdgMemberId ? [directory.get(lookup.gdgMemberId)].filter(Boolean)
      : emails.get(lookup.verifiedEmail) || [];
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ matches }));
  });
  await new Promise(resolve => membershipServer.listen(0, '127.0.0.1', resolve));
  const club = (name, departmentCode = 'tech') => {
    const record = { gdgMemberId: `club-${prefix}-${name}`, publicId: `${prefix}_${name}`,
      departmentCode, displayName: `GDG ${name}`, eligible: true };
    directory.set(record.gdgMemberId, record);
    emails.set(`${name}@example.invalid`, [record]);
    return record;
  };
  const a = club('alice');
  const b = club('bobby', 'pr');
  const split = club('split');
  const notice = club('notice');
  const focus = club('focus');
  emails.set('ambiguous@example.invalid', [a, b]);
  emails.set('duplicate@example.invalid', [a]);
  const expiresAt = () => Date.now() + 60000;
  const clerk = {
    verify: async request => {
      const name = request.headers.authorization?.match(/^Bearer fixture-([a-z]+)$/)?.[1];
      return name ? { userId: `clerk-${prefix}-${name}`, expiresAt: expiresAt() } : null;
    },
    profile: async userId => {
      const name = userId.split('-').at(-1);
      return { verifiedEmail: name === 'unverified' ? undefined : `${name}@example.invalid`, displayName: 'Clerk Fixture' };
    },
  };
  const config = { databaseUrl, origins: [origin], launchDate: null, push: { publicKey: 'fixture-public' },
    membership: { url: `http://127.0.0.1:${membershipServer.address().port}/lookup`, token: 'directory-fixture' } };
  const dependencies = { clerk, logger: false, runWorker: false, sendPush: async () => {} };
  const app = await buildApp(config, dependencies);
  const second = await buildApp(config, dependencies);
  t.after(async () => {
    await Promise.all([app.close(), second.close(), owner.end(), workerDb.end()]);
    await new Promise(resolve => {
      membershipServer.close(resolve);
      membershipServer.closeAllConnections();
    });
  });

  const headers = name => ({ authorization: `Bearer fixture-${name}`, origin });
  async function call(name, method, path, body, status = 200, extra = {}, target = app) {
    const response = await target.inject({ method, url: `/api${path}`, payload: body,
      headers: { ...headers(name), ...extra } });
    assert.equal(response.statusCode, status, response.body);
    return response.payload ? response.json() : undefined;
  }
  const get = (name, path) => call(name, 'GET', path);
  const post = (name, path, body, status) => call(name, 'POST', path, body, status);

  await t.test('trusted enrollment, eligibility, and public directory fields', async () => {
    assert.equal((await app.inject('/ready')).statusCode, 200);
    const enroll = await Promise.all([get('alice', '/me'), get('alice', '/me')]);
    assert.deepEqual(enroll[0], enroll[1]);
    assert.deepEqual(enroll[0], { publicId: a.publicId, displayName: a.displayName,
      department: { code: 'tech', name: 'Tech' }, savedSeconds: 0, xp: 0, level: 1, coinBalance: 0 });
    assert(lookups.some(lookup => lookup.verifiedEmail === 'alice@example.invalid'));
    await get('alice', '/me');
    assert.equal(lookups.at(-1).gdgMemberId, a.gdgMemberId);
    assert.equal(lookups.at(-1).verifiedEmail, undefined);
    for (const name of ['unknown', 'ambiguous', 'unverified', 'duplicate']) {
      await call(name, 'GET', '/me', undefined, 403);
    }
    b.eligible = false;
    await call('bobby', 'GET', '/me', undefined, 403);
    b.eligible = true;
    await get('bobby', '/me');
    assert.equal((await get('alice', `/members/search?q=${a.publicId.toUpperCase()}`)).members[0].publicId, a.publicId);
    assert.deepEqual((await get('alice', '/members/search?q=%25')).members, []);
    const island = await get('alice', '/departments/pr/members');
    assert.deepEqual(island.members.find(member => member.publicId === b.publicId), {
      publicId: b.publicId, displayName: b.displayName, department: { code: 'pr', name: 'PR' }, appearance: {},
    });
    assert.equal((await get('alice', '/departments')).departments.length, 4);
    assert.deepEqual((await get('alice', '/levels')).levels.at(-1), { level: 20, minimumXp: 6270 });
  });

  await t.test('original Study Space timer, points, rankings, purchases and world ownership', async () => {
    const overview = () => get('alice', '/study-space?zone=Asia%2FRiyadh');
    const original = await overview();
    assert.equal(original.active, null);
    assert.equal(original.stats.balance, 0);
    assert.equal((await app.inject('/api/study-space?zone=Asia%2FRiyadh')).statusCode, 401);
    await call('alice', 'GET', '/study-space?zone=not-a-zone', undefined, 400);
    await post('alice', '/study-space/purchases', { itemId: 'title-focus' }, 409);
    await post('alice', '/study-space/timer/start', { seconds: 0 }, 400);
    const [started, repeat] = await Promise.all([
      post('alice', '/study-space/timer/start', { seconds: 10800 }),
      call('alice', 'POST', '/study-space/timer/start', { seconds: 10800 }, 200, {}, second),
    ]);
    assert.equal(started.id, repeat.id);
    assert.equal(started.status, 'running');
    assert.equal((await overview()).active.id, started.id);
    await owner.query(`
      UPDATE timero.study_space_sessions SET started_at = clock_timestamp() - interval '3 hours',
        deadline_at = clock_timestamp() + interval '130 minutes' WHERE id = $1`, [started.id]);
    const timer = `/study-space/timer/${started.id}`;
    await post('bobby', `${timer}/pause`, undefined, 404);
    const paused = await post('alice', `${timer}/pause`);
    assert.equal(paused.status, 'paused');
    assert.equal(paused.deadlineAt, null);
    assert(paused.pausedRemainingMs > 7700000);
    assert.equal((await overview()).active.pausedRemainingMs, paused.pausedRemainingMs);
    assert.equal((await overview()).stats.points, 0);
    await post('alice', `${timer}/save`, undefined, 409);
    assert.equal((await post('alice', `${timer}/resume`)).status, 'running');
    for (const elapsedMs of [3600000, 7200000]) {
      await owner.query(`UPDATE timero.study_space_sessions SET deadline_at = clock_timestamp()
        + (planned_ms - $2 - 1000) * interval '1 millisecond' WHERE id = $1`, [started.id, elapsedMs]);
      assert.equal((await overview()).active.checkpoint.elapsedMs, elapsedMs);
      await post('alice', `${timer}/checkpoint/continue`, { elapsedMs });
    }
    const pending = await post('alice', `${timer}/end`);
    assert.equal(pending.status, 'pending');
    assert(pending.elapsedMs >= 7200000 && pending.elapsedMs < 7300000);
    assert.equal((await overview()).active.elapsedMs, pending.elapsedMs);
    assert.equal((await overview()).stats.points, 0);
    assert.equal((await post('alice', '/study-space/timer/start', { seconds: 600 })).id, started.id);
    const [saved, savedAgain] = await Promise.all([post('alice', `${timer}/save`), post('alice', `${timer}/save`)]);
    assert.deepEqual(saved, savedAgain);
    assert.equal(saved.status, 'saved');
    assert.equal(saved.elapsedMs, pending.elapsedMs);
    assert.equal(saved.points, 4);
    const completed = await overview();
    assert.equal(completed.active, null);
    assert.equal(completed.stats.totalMs, saved.elapsedMs);
    assert.equal(completed.stats.todayMs, saved.elapsedMs);
    assert.equal(completed.stats.streak, 1);
    for (const board of Object.values(completed.standings)) {
      assert.equal(board.members.find(member => member.publicId === a.publicId).points, 4);
      assert(board.departments.some(dept => dept.code === 'tech' && dept.participants > 0));
    }
    await Promise.all([
      post('alice', '/study-space/purchases', { itemId: 'tree' }, 204),
      post('alice', '/study-space/purchases', { itemId: 'tree' }, 204),
    ]);
    await post('alice', '/study-space/purchases', { itemId: 'bench' }, 204);
    await post('alice', '/study-space/purchases', { itemId: 'title-focus' }, 204);
    await call('alice', 'PUT', '/study-space/title', { itemId: 'title-focus' }, 204);
    await call('bobby', 'PUT', '/study-space/placements/tree', { plotId: 'west' }, 404);
    await call('alice', 'PUT', '/study-space/placements/tree', { plotId: 'west' }, 204);
    await call('alice', 'PUT', '/study-space/placements/bench', { plotId: 'west' }, 409);
    await call('alice', 'PUT', '/study-space/placements/tree', { plotId: 'east' }, 204);
    const after = await overview();
    assert.equal(after.stats.balance, 2);
    assert.equal(after.items.filter(item => item.itemId === 'tree').length, 1);
    assert.equal(after.members.find(member => member.publicId === a.publicId).titleId, 'title-focus');
    const visit = await get('bobby', `/study-space/worlds/${a.publicId}`);
    assert.equal(visit.items.find(item => item.itemId === 'tree').plotId, 'east');
    assert.equal((await get('alice', '/store/balance')).coinBalance, 0);

    const expiring = await post('alice', '/study-space/timer/start', { seconds: 600 });
    await owner.query(`
      UPDATE timero.study_space_sessions SET started_at = clock_timestamp() - interval '601 seconds',
        deadline_at = clock_timestamp() - interval '1 second' WHERE id = $1`, [expiring.id]);
    const expired = await overview();
    assert.equal(expired.active.status, 'pending');
    assert.equal(expired.active.elapsedMs, 600000);
    await post('alice', `/study-space/timer/${expiring.id}/discard`, undefined, 204);
    await post('alice', `/study-space/timer/${expiring.id}/save`, undefined, 404);
    const discarded = await overview();
    assert.equal(discarded.active, null);
    assert.equal(discarded.stats.totalMs, saved.elapsedMs);
    assert.equal(discarded.stats.balance, 2);

    const racing = await post('alice', '/study-space/timer/start', { seconds: 600 });
    const racePath = `/api/study-space/timer/${racing.id}`;
    await post('alice', `/study-space/timer/${racing.id}/end`);
    const [save, discard] = await Promise.all([
      app.inject({ method: 'POST', url: `${racePath}/save`, headers: headers('alice') }),
      second.inject({ method: 'POST', url: `${racePath}/discard`, headers: headers('alice') }),
    ]);
    assert([200, 404].includes(save.statusCode));
    assert.equal(discard.statusCode, save.statusCode === 200 ? 409 : 204);
  });

  await t.test('focus modes restore across clients and continue once after a completed break', async () => {
    const path = '/study-space?zone=Asia%2FRiyadh';
    const fromOtherClient = () => call('focus', 'GET', path, undefined, 200, {}, second);
    const startPath = '/study-space/timer/start';
    await post('focus', startPath, { mode: 'pomodoro', seconds: 600 }, 409);
    await post('focus', startPath, { mode: 'break', seconds: 300 }, 400);

    for (const [mode, seconds, breakMs, points] of [['pomodoro', 1500, 300000, 1], ['deep', 3000, 600000, 2]]) {
      const started = await post('focus', startPath, { mode, seconds });
      const timer = `/study-space/timer/${started.id}`;
      assert.equal(started.mode, mode);
      assert.equal(started.plannedMs, seconds * 1000);
      assert.equal(started.break, null);
      await post('focus', `${timer}/break/start`, undefined, 409);
      await post('bobby', `${timer}/break/start`, undefined, 404);
      await owner.query(`UPDATE timero.study_space_sessions
        SET started_at = statement_timestamp() - make_interval(secs => $2 + 1),
            deadline_at = statement_timestamp() - interval '1 second' WHERE id = $1`, [started.id, seconds]);
      const ready = await fromOtherClient();
      assert.deepEqual(ready.active.break, { status: 'ready', durationMs: breakMs, deadlineAt: null, pausedRemainingMs: 0 });
      await post('focus', `${timer}/continue`, undefined, 409);
      const running = await post('focus', `${timer}/break/start`);
      assert.equal(running.break.status, 'running');
      assert.equal((await post('focus', `${timer}/break/start`)).break.deadlineAt, running.break.deadlineAt);
      const paused = await post('focus', `${timer}/break/pause`);
      assert.equal(paused.break.status, 'paused');
      assert(paused.break.pausedRemainingMs > 0 && paused.break.pausedRemainingMs <= breakMs);
      assert.deepEqual((await fromOtherClient()).active.break, paused.break);
      assert.equal((await post('focus', `${timer}/break/resume`)).break.status, 'running');
      await owner.query(`UPDATE timero.study_space_sessions
        SET break_deadline_at = clock_timestamp() - interval '1 second' WHERE id = $1`, [started.id]);
      const completed = await fromOtherClient();
      assert.equal(completed.active.break.status, 'completed');
      assert.equal(completed.stats.points, ready.stats.points);

      const [next, repeated] = await Promise.all([
        post('focus', `${timer}/continue`),
        call('focus', 'POST', `${timer}/continue`, undefined, 200, {}, second),
      ]);
      assert.equal(next.id, repeated.id);
      assert.notEqual(next.id, started.id);
      assert.equal(next.mode, mode);
      assert.equal(next.break, null);
      const recorded = await fromOtherClient();
      assert.equal(recorded.stats.points, ready.stats.points + points);
      assert.equal(recorded.standings.overall.members.find(row => row.publicId === focus.publicId).points, recorded.stats.points);
      const nextTimer = `/study-space/timer/${next.id}`;
      assert.equal((await post('focus', `${nextTimer}/end`)).break, null);
      await post('focus', `${nextTimer}/discard`, undefined, 204);
      await post('focus', `${timer}/continue`, undefined, 409);
    }
  });

  await t.test('long timers stop at each active hour, even after a late reload', async () => {
    const member = club('checkpoint');
    const start = seconds => post('checkpoint', '/study-space/timer/start', { seconds });
    const overview = () => call('checkpoint', 'GET', '/study-space?zone=Asia%2FRiyadh', undefined, 200, {}, second);
    const withoutCheckpoint = await start(7199);
    assert.equal(withoutCheckpoint.checkpointAt, null);
    await post('checkpoint', `/study-space/timer/${withoutCheckpoint.id}/end`);
    await post('checkpoint', `/study-space/timer/${withoutCheckpoint.id}/discard`, undefined, 204);

    const focus = await start(21600);
    const timer = `/study-space/timer/${focus.id}`;
    assert.equal(Date.parse(focus.checkpointAt) - Date.parse(focus.startedAt), 3600000);
    await post('checkpoint', `${timer}/checkpoint/start`, { elapsedMs: 3600000 }, 409);
    await post('bobby', `${timer}/checkpoint/continue`, { elapsedMs: 3600000 }, 404);
    await owner.query(`UPDATE timero.study_space_sessions SET started_at = clock_timestamp() - interval '7 hours',
      deadline_at = clock_timestamp() - interval '1 hour' WHERE id = $1`, [focus.id]);
    const first = await overview();
    assert.equal(first.active.status, 'paused');
    assert.equal(first.active.pausedRemainingMs, 18000000);
    assert.deepEqual(first.active.checkpoint, { elapsedMs: 3600000 });
    assert.equal(first.active.break.status, 'ready');
    assert.equal(first.stats.points, 0);
    await post('checkpoint', `${timer}/resume`, undefined, 409);
    const body = { elapsedMs: 3600000 };
    const rest = await post('checkpoint', `${timer}/checkpoint/start`, body);
    assert.equal(rest.break.status, 'running');
    assert.equal(rest.break.durationMs, 300000);
    await post('checkpoint', `${timer}/checkpoint/continue`, body, 409);
    const paused = await post('checkpoint', `${timer}/checkpoint/pause`, body);
    assert.deepEqual((await overview()).active.break, paused.break);
    await post('checkpoint', `${timer}/checkpoint/resume`, body);
    await owner.query(`UPDATE timero.study_space_sessions SET break_deadline_at = clock_timestamp() - interval '1 second'
      WHERE id = $1`, [focus.id]);
    const rested = await overview();
    assert.equal(rested.active.break.status, 'completed');
    assert.equal(rested.active.pausedRemainingMs, 18000000);
    await post('checkpoint', `${timer}/continue`, undefined, 409);
    const resumed = await post('checkpoint', `${timer}/checkpoint/continue`, body);
    assert.equal(resumed.id, focus.id);
    assert.equal(resumed.status, 'running');
    assert.equal(Date.parse(resumed.deadlineAt) - Date.parse(resumed.checkpointAt), 14400000);

    for (const elapsedMs of [7200000, 10800000, 14400000, 18000000]) {
      await owner.query(`UPDATE timero.study_space_sessions SET deadline_at = clock_timestamp()
        + (planned_ms - $2 - 1000) * interval '1 millisecond' WHERE id = $1`, [focus.id, elapsedMs]);
      const current = await overview();
      assert.equal(current.active.pausedRemainingMs, 21600000 - elapsedMs);
      assert.deepEqual(current.active.checkpoint, { elapsedMs });
      await post('checkpoint', `${timer}/checkpoint/continue`, body, 409);
      await post('checkpoint', `${timer}/checkpoint/continue`, { elapsedMs });
    }
    await owner.query(`UPDATE timero.study_space_sessions SET deadline_at = clock_timestamp() - interval '1 second'
      WHERE id = $1`, [focus.id]);
    assert.equal((await overview()).active.status, 'pending');
    assert.equal((await post('checkpoint', `${timer}/save`)).elapsedMs, 21600000);
    const saved = await overview();
    assert.equal(saved.stats.points, 14);
    assert.equal(saved.standings.overall.members.find(row => row.publicId === member.publicId).elapsedMs, 21600000);
  });

  await t.test('both study timer APIs cap whole-second durations at six hours', async () => {
    club('duration');
    const studyStart = '/study-space/timer/start';
    const studyOverview = '/study-space?zone=Asia%2FRiyadh';
    const timerStart = '/timer/start';

    for (const seconds of [21601, 21599.5]) {
      await post('duration', studyStart, { seconds, mode: 'timer' }, 400);
      await post('duration', timerStart, { plannedSeconds: seconds }, 400);
    }
    assert.equal((await get('duration', studyOverview)).active, null);
    assert.equal((await get('duration', '/timer/current')).session, null);

    const study = await post('duration', studyStart, { seconds: 21600, mode: 'timer' });
    assert.equal(study.plannedMs, 21600000);
    await post('duration', studyStart, { seconds: 21601 }, 400);
    assert.equal((await get('duration', studyOverview)).active.id, study.id);
    await post('duration', `/study-space/timer/${study.id}/end`);
    await post('duration', `/study-space/timer/${study.id}/discard`, undefined, 204);

    const { session } = await post('duration', timerStart, { plannedSeconds: 21600 });
    assert.equal(session.plannedSeconds, 21600);
    await post('duration', `/timer/${session.id}/end`);
    await post('duration', `/timer/${session.id}/discard`);
  });

  await t.test('timer transitions, one current session, elapsed seconds, and reward rounding', async () => {
    assert.equal((await get('alice', '/timer/current')).session, null);
    const running = await post('alice', '/timer/start', { plannedSeconds: 3600 });
    const id = running.session.id;
    assert.equal((await post('alice', '/timer/start', { plannedSeconds: 600 })).session.id, id);
    assert.equal((await post('alice', `/timer/${id}/save`, undefined, 409)).error.code, 'state_conflict');
    assert.equal((await post('bobby', `/timer/${id}/end`, undefined, 404)).error.code, 'not_found');
    const paused = (await post('alice', `/timer/${id}/pause`)).session;
    assert.equal(paused.status, 'paused');
    assert.equal(paused.expectedEndAt, null);
    assert.equal((await get('alice', '/timer/current')).session.remainingMs, paused.remainingMs);
    assert.equal((await post('alice', `/timer/${id}/resume`)).session.status, 'running');
    await post('alice', `/timer/${id}/pause`);
    await owner.query(`
      WITH deleted AS (DELETE FROM timero.study_intervals WHERE session_id = $1 RETURNING session_id),
           bounds AS (SELECT clock_timestamp() - interval '1810 seconds' AS began)
      INSERT INTO timero.study_intervals (session_id, started_at, ended_at)
      SELECT session_id, began, began + interval '1805.8 seconds' FROM (SELECT DISTINCT session_id FROM deleted) s, bounds`, [id]);
    const ended = (await post('alice', `/timer/${id}/end`)).session;
    assert.equal(ended.elapsedSeconds, 1805);
    assert.equal((await post('alice', '/timer/start', { plannedSeconds: 1 })).session.status, 'pending');
    const saved = await Promise.all([post('alice', `/timer/${id}/save`), post('alice', `/timer/${id}/save`)]);
    assert.deepEqual(saved[0].session, saved[1].session);
    assert.equal(saved[0].session.xpAwarded, 30);
    assert.equal(saved[0].session.coinsAwarded, 18);
    const first = await insertPending(owner, a.gdgMemberId, 294);
    const remainder = (await post('alice', `/timer/${first}/save`)).session;
    assert.equal(remainder.xpAwarded, 4);
    assert.equal(remainder.coinsAwarded, 0);
    const last = await insertPending(owner, a.gdgMemberId, 1);
    const rounded = (await post('alice', `/timer/${last}/save`)).session;
    assert.equal(rounded.xpAwarded, 1);
    assert.equal(rounded.coinsAwarded, 3);
    assert.equal((await get('alice', '/me')).savedSeconds, 2100);
  });

  await t.test('concurrent Save and Discard have one outcome', async () => {
    const id = await insertPending(owner, a.gdgMemberId, 300);
    const [save, discard] = await Promise.all(['save', 'discard'].map(action =>
      second.inject({ method: 'POST', url: `/api/timer/${id}/${action}`, headers: headers('alice') })));
    assert.equal(discard.statusCode, 200);
    const discarded = discard.json().discarded;
    assert.equal(save.statusCode, discarded ? 404 : 200);
    assert.equal((await get('alice', '/me')).savedSeconds, discarded ? 2100 : 2400);
    assert.equal((await get('alice', '/timer/current')).session, null);
  });

  await t.test('Riyadh week split and department transfer', async () => {
    await get('split', '/me');
    const { rows: [weeks] } = await owner.query(`
      SELECT (week - 21)::text AS older, (week - 14)::text AS newer
      FROM (SELECT timero.study_week_start(now()) AS week) AS this_week`);
    const id = await insertPending(owner, split.gdgMemberId, 1800,
      "(timero.study_week_start(now())::timestamp - interval '14 days 10 minutes') AT TIME ZONE 'Asia/Riyadh'");
    split.departmentCode = 'media';
    assert.equal((await get('split', '/me')).department.code, 'media');
    await post('split', `/timer/${id}/save`);
    for (const [week, seconds] of [[weeks.older, 600], [weeks.newer, 1200]]) {
      const board = await get('split', `/leaderboards/member?period=week&week=${week}`);
      assert.equal(board.entries.find(entry => entry.publicId === split.publicId).savedSeconds, seconds);
      const department = await get('split', `/leaderboards/department?period=week&week=${week}`);
      assert(department.entries.find(entry => entry.department.code === 'tech').savedSeconds >= seconds);
      assert(!department.entries.some(entry => entry.department.code === 'media'));
    }
    const all = await get('split', '/leaderboards/member?period=all');
    assert.equal(all.entries.find(entry => entry.publicId === split.publicId).savedSeconds, 1800);
    assert((await get('split', '/leaderboards/weeks')).weeks.includes(weeks.older));
    await get('split', '/leaderboards/department');
    await call('split', 'GET', '/leaderboards/member?period=week&week=2026-02-30', undefined, 400);
  });

  await t.test('hour rewards, purchase replay, copies, resale, and world ownership', async () => {
    const { items } = await get('bobby', '/store/catalog');
    const tree = items.find(item => item.sku === 'world-tree');
    const hoodie = items.find(item => item.sku === 'devu-hoodie');
    await call('bobby', 'POST', '/store/purchases', { catalogItemId: hoodie.catalogItemId, quantity: 1 },
      409, { 'idempotency-key': randomUUID() });
    const hour = await insertPending(owner, b.gdgMemberId, 3600);
    const saved = (await post('bobby', `/timer/${hour}/save`)).session;
    assert.equal(saved.xpAwarded, 60);
    assert.equal(saved.coinsAwarded, 36);
    assert.equal((await get('bobby', '/store/balance')).level, 2);
    await post('bobby', '/store/purchases', { catalogItemId: tree.catalogItemId, quantity: 4 }, 400);
    const purchaseKey = { 'idempotency-key': randomUUID() };
    const purchase = (quantity, status = 200) => call('bobby', 'POST', '/store/purchases',
      { catalogItemId: tree.catalogItemId, quantity }, status, purchaseKey);
    const [first, secondReceipt] = await Promise.all([purchase(4), purchase(4)]);
    assert.deepEqual(first, secondReceipt);
    assert.equal(new Set(first.copyIds).size, 4);
    assert.equal(first.totalPrice, 24);
    await purchase(3, 409);
    assert.equal((await get('bobby', '/store/balance')).coinBalance, 12);
    const [copyId] = first.copyIds;
    const path = `/me/world/decorations/${copyId}`;
    const decor = { position: [1, 2, 3], rotation: [0, 1.5, 0] };
    await call('alice', 'PUT', path, decor, 409);
    await call('bobby', 'PUT', path, decor, 204);
    await call('alice', 'PUT', path, decor, 409);
    assert.equal((await get('bobby', '/inventory')).items.length, 3);
    const visit = await get('alice', `/worlds/${b.publicId}`);
    assert.equal(visit.canEdit, false);
    assert.deepEqual(visit.decorations[0], { sku: tree.sku, assetKey: tree.assetKey, ...decor });
    assert.equal((await get('bobby', `/worlds/${b.publicId}`)).decorations[0].copyId, copyId);
    assert.equal((await call('alice', 'DELETE', path)).removed, false);
    await post('bobby', `/inventory/${copyId}/resell`, undefined, 409);
    assert.equal((await call('bobby', 'DELETE', path)).removed, true);
    await owner.query('UPDATE timero.catalog_items SET coin_price = 7 WHERE id = $1', [tree.catalogItemId]);
    try {
      const refunds = await Promise.all([
        post('bobby', `/inventory/${copyId}/resell`), post('bobby', `/inventory/${copyId}/resell`),
      ]);
      assert.deepEqual(refunds, [{ refund: 6 }, { refund: 6 }]);
      assert.equal((await get('bobby', '/store/balance')).coinBalance, 18);
      assert.deepEqual(await purchase(4), first);
    } finally {
      await owner.query('UPDATE timero.catalog_items SET coin_price = 6 WHERE id = $1', [tree.catalogItemId]);
    }
    const outfit = await call('bobby', 'POST', '/store/purchases',
      { catalogItemId: hoodie.catalogItemId, quantity: 1 }, 200, { 'idempotency-key': randomUUID() });
    const [outfitId] = outfit.copyIds;
    const slot = '/me/world/equipment/clothing';
    await call('alice', 'PUT', slot, { copyId: outfitId }, 409);
    await call('bobby', 'PUT', slot, { copyId: outfitId }, 204);
    assert.deepEqual((await get('alice', `/worlds/${b.publicId}`)).appearance.clothing,
      { sku: hoodie.sku, assetKey: hoodie.assetKey });
    await call('bobby', 'PUT', slot, { copyId: null }, 204);
    assert((await get('bobby', '/inventory')).items.some(item => item.copyId === outfitId));
  });

  await t.test('server expiry, push subscription ownership, retry, and outbox deduplication', async () => {
    const endpoint = `https://fcm.googleapis.com/fcm/send/${prefix}`;
    const keys = { p256dh: webPush.generateVAPIDKeys().publicKey,
      auth: Buffer.alloc(16).toString('base64url') };
    await post('notice', '/push/subscriptions', { endpoint: 'https://localhost/push', keys, deviceId: 'browser' }, 400);
    const registration = { endpoint, keys, deviceId: 'browser' };
    const { subscriptionId } = await post('notice', '/push/subscriptions', registration);
    assert.deepEqual(await post('notice', '/push/subscriptions', registration), { subscriptionId });
    assert.equal((await call('alice', 'DELETE', `/push/subscriptions/${subscriptionId}`)).removed, false);
    const { session } = await post('notice', '/timer/start', { plannedSeconds: 600 });
    await transaction(owner, async db => {
      await db.query(`
        UPDATE timero.study_sessions SET started_at = now() - interval '700 seconds',
          expected_end_at = now() - interval '100 seconds' WHERE id = $1`, [session.id]);
      await db.query(`
        UPDATE timero.study_intervals SET started_at = now() - interval '700 seconds' WHERE session_id = $1`, [session.id]);
    });
    let sends = 0;
    const send = async row => {
      if (row.session_id !== session.id) return;
      assert.equal(row.endpoint, endpoint);
      sends += 1;
      if (sends === 1) throw Object.assign(new Error('temporary provider error'), { statusCode: 429 });
    };
    const worker = createWorker(workerDb, send, app.log);
    await worker.settleDue();
    const { rows: [pending] } = await owner.query('SELECT status, elapsed_seconds FROM timero.study_sessions WHERE id = $1', [session.id]);
    assert.deepEqual(pending, { status: 'pending', elapsed_seconds: 600 });
    await Promise.all([worker.deliverDue(), worker.deliverDue()]);
    await worker.deliverDue();
    assert.equal(sends, 1);
    await owner.query('UPDATE timero.completion_notifications SET retry_at = now() WHERE session_id = $1', [session.id]);
    await Promise.all([worker.deliverDue(), worker.deliverDue()]);
    assert.equal(sends, 2);
    await worker.deliverDue();
    assert.equal(sends, 2);
    assert.equal((await get('notice', '/me')).savedSeconds, 0);
    assert.equal((await post('notice', `/timer/${session.id}/discard`)).discarded, true);
  });

  await t.test('SSE receives committed changes across Fastify instances and reloads on reconnect', async () => {
    const url = await app.listen({ host: '127.0.0.1', port: 0 });
    const abort = new AbortController();
    const open = () => fetch(`${url}/api/timer/events`, {
      headers: { ...headers('alice'), connection: 'close' },
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(7000)]),
    });
    const readEvents = async response => {
      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /^text\/event-stream/);
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      return async () => {
        while (!buffer.includes('\n\n')) {
          const { value, done } = await reader.read();
          assert.equal(done, false);
          buffer += value;
        }
        const boundary = buffer.indexOf('\n\n');
        const frame = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        return frame;
      };
    };
    try {
      const next = await readEvents(await open());
      assert.match(await next(), /event: snapshot[\s\S]*"session":null/);
      const other = await call('bobby', 'POST', '/timer/start', { plannedSeconds: 600 }, 200, {}, second);
      await assert.rejects(transaction(owner, async db => {
        await db.query('SELECT timero.start_study_session(member_id, 600) FROM timero.member_profiles WHERE public_id = $1',
          [a.publicId]);
        throw new Error('rollback fixture');
      }), /rollback fixture/);
      const event = next();
      assert.equal(await Promise.race([event, delay(100, 'no event')]), 'no event');
      const { session } = await call('alice', 'POST', '/timer/start', { plannedSeconds: 600 }, 200, {}, second);
      assert.match(await event, /event: timer/);
      assert.equal((await get('alice', '/timer/current')).session.id, session.id);
      await call('alice', 'POST', `/timer/${session.id}/end`, undefined, 200, {}, second);
      assert.match(await next(), /event: timer/);
      await call('alice', 'POST', `/timer/${session.id}/discard`, undefined, 200, {}, second);
      assert.match(await next(), /event: timer/);
      const pending = await insertPending(owner, a.gdgMemberId, 1);
      assert.match(await next(), /event: timer/);
      await call('alice', 'POST', `/timer/${pending}/save`, undefined, 200, {}, second);
      assert.match(await next(), /event: timer/);
      await post('bobby', `/timer/${other.session.id}/end`);
      await post('bobby', `/timer/${other.session.id}/discard`);
      const reconnect = await readEvents(await open());
      assert.match(await reconnect(), /event: snapshot[\s\S]*"session":null/);
    } finally {
      abort.abort();
    }
  });
});

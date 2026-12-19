import Fastify, { LogController } from 'fastify';
import cors from '@fastify/cors';
import { createClerkAuth } from './clerk.js';
import { createPool } from './db.js';
import { ApiError, safeDiagnostic, sendError } from './http.js';
import { createLiveEvents } from './live.js';
import { createMembershipDirectory, memberGuard } from './membership.js';
import { createPushSender, createWorker } from './push.js';
import { leaderboardRoutes } from './routes/leaderboards.js';
import { pushRoutes } from './routes/push.js';
import { storeRoutes } from './routes/store.js';
import { timerRoutes } from './routes/timer.js';
import { studySpaceRoutes } from './routes/study-space.js';
import { worldRoutes } from './routes/worlds.js';

export async function buildApp(config, dependencies = {}) {
  const clerk = dependencies.clerk ?? await createClerkAuth(config.clerk);
  const membership = dependencies.membership ?? createMembershipDirectory(config.membership);
  const sendPush = dependencies.sendPush ?? createPushSender(config.push);
  const app = Fastify({
    logger: dependencies.logger ?? true,
    logController: new LogController({ disableRequestLogging: true }),
    bodyLimit: 32768,
    ajv: { customOptions: { removeAdditional: false } },
  });
  const db = createPool(config.databaseUrl);
  db.on('error', error => app.log.warn({ diagnostic: safeDiagnostic(error) }, 'PostgreSQL pool connection closed'));
  const events = createLiveEvents(config.databaseUrl, app.log);
  const worker = createWorker(db, sendPush, app.log);

  app.setErrorHandler(sendError);
  app.setNotFoundHandler((request, reply) =>
    sendError(new ApiError(404, 'not_found', 'The requested route was not found.'), request, reply));
  app.register(cors, {
    origin: config.origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key'],
  });
  app.get('/health', () => ({ status: 'ok' }));
  app.get('/ready', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    try {
      await db.query(`
        SELECT s.planned_ms FROM timero.member_profiles CROSS JOIN timero.study_space_sessions AS s LIMIT 0`);
      return { status: 'ready' };
    } catch {
      throw new ApiError(503, 'database_unavailable', 'PostgreSQL is unavailable.');
    }
  });

  app.register(async api => {
    api.decorateRequest('member', null);
    api.addHook('onRequest', memberGuard({ db, clerk, membership, origins: config.origins }));
    for (const routes of [worldRoutes, timerRoutes, leaderboardRoutes, storeRoutes, pushRoutes, studySpaceRoutes]) {
      api.register(routes, { db, config, events });
    }
  }, { prefix: '/api' });

  if (dependencies.runWorker !== false) app.addHook('onReady', async () => { worker.start(); });
  app.addHook('preClose', () => events.close());
  app.addHook('onClose', async () => {
    await worker.stop();
    await db.end();
  });
  return app;
}

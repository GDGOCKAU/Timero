import { PassThrough } from 'node:stream';
import pg from 'pg';
import { pgOptions } from './db.js';
import { ApiError, safeDiagnostic } from './http.js';

export function createLiveEvents(connectionString, log) {
  const listeners = new Map();
  let total = 0;
  let client;
  let connecting;
  let shuttingDown = false;

  function disconnected(connection, error) {
    if (client !== connection) return;
    client = null;
    if (error) log.warn({ diagnostic: safeDiagnostic(error) }, 'Timer event listener disconnected');
    for (const group of listeners.values()) {
      for (const listener of group) listener.close();
    }
    void connection.end().catch(() => {});
  }

  async function ensureConnection() {
    if (shuttingDown) return;
    if (connecting) return connecting;
    if (client) return;
    const connection = new pg.Client(pgOptions(connectionString));
    client = connection;
    connection.on('error', error => disconnected(connection, error));
    connection.on('end', () => disconnected(connection));
    connection.on('notification', event => {
      for (const listener of listeners.get(event.payload) || []) listener.change();
    });
    connecting = (async () => {
      try {
        await connection.connect();
        await connection.query('LISTEN timero_study_change');
      } catch (error) {
        disconnected(connection, error);
      } finally {
        connecting = null;
      }
    })();
    return connecting;
  }

  return {
    async stream(request, reply, getTimer) {
      const { id, expiresAt } = request.member;
      await ensureConnection();
      if (!client || shuttingDown) {
        throw new ApiError(503, 'events_unavailable', 'Live timer updates are unavailable.');
      }
      const lifetime = Math.min(60000, expiresAt - Date.now());
      if (!Number.isFinite(lifetime) || lifetime <= 0) {
        throw new ApiError(401, 'unauthenticated', 'Refresh the Clerk session token and reconnect.');
      }
      const group = listeners.get(id) || new Set();
      if (total >= 500 || group.size >= 8) {
        throw new ApiError(429, 'too_many_streams', 'Too many live timer streams are open.');
      }

      const stream = new PassThrough();
      let ready = false;
      let dirty = false;
      const listener = {
        change() {
          if (!ready) dirty = true;
          else write('event: timer\ndata: {"changed":true}\n\n');
        },
        close() {
          if (!group.delete(listener)) return;
          total -= 1;
          if (!group.size) listeners.delete(id);
          clearInterval(heartbeat);
          clearTimeout(expiration);
          stream.end();
        },
      };
      function write(data) {
        if (!stream.write(data)) {
          listener.close();
          stream.destroy();
        }
      }
      listeners.set(id, group);
      group.add(listener);
      total += 1;
      const expiration = setTimeout(listener.close, lifetime);
      const heartbeat = setInterval(() => write(': keepalive\n\n'), 15000);
      reply.raw.once('close', listener.close);

      try {
        const state = await getTimer();
        if (reply.raw.destroyed) return reply.hijack();
        if (!group.has(listener)) {
          throw new ApiError(503, 'events_unavailable', 'The live timer connection closed. Reconnect to retry.');
        }
        reply.header('Content-Type', 'text/event-stream; charset=utf-8');
        reply.header('Cache-Control', 'private, no-store, no-transform');
        reply.header('X-Accel-Buffering', 'no');
        write(`event: snapshot\ndata: ${JSON.stringify(state)}\n\n`);
        ready = true;
        if (dirty) listener.change();
        return reply.send(stream);
      } catch (error) {
        listener.close();
        throw error;
      }
    },

    async close() {
      shuttingDown = true;
      for (const group of listeners.values()) {
        for (const listener of group) listener.close();
      }
      await connecting;
      const connection = client;
      client = null;
      await connection?.end();
    },
  };
}

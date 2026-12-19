import { transaction } from '../db.js';
import { ApiError, dbId, department, id, object, page, progress, publicId } from '../http.js';

const appearanceKind = { type: 'string', enum: ['skin', 'clothing', 'appearance'] };
const vector = { type: 'array', minItems: 3, maxItems: 3, items: { type: 'number' } };
const copyParam = object({ copyId: id });
const notFound = () => new ApiError(404, 'not_found', 'The requested member was not found.');

function member(row) {
  return { publicId: row.public_id, displayName: row.display_name,
    department: { code: row.department_code, name: row.department_name } };
}

function asset(row, owner) {
  return { sku: row.sku, assetKey: row.asset_key, ...(owner ? { copyId: row.owned_item_id } : {}) };
}

const appearance = `coalesce((
  SELECT jsonb_object_agg(a.kind, jsonb_build_object('sku', a.sku, 'assetKey', a.asset_key))
  FROM timero.world_equipped_assets AS a WHERE a.world_member_id = m.member_id
), '{}'::jsonb) AS appearance`;

function directoryRow(row) {
  return { ...member(row), appearance: row.appearance };
}

const lookup = `SELECT m.*, ${appearance} FROM timero.member_profiles AS m`;

export async function worldRoutes(app, { db }) {
  app.get('/me', async request => {
    const { rows: [row] } = await db.query(`
      SELECT d.*, p.saved_seconds, p.xp, p.coin_balance, p.level FROM timero.member_profiles AS d
      JOIN timero.member_progress AS p USING (member_id) WHERE d.member_id = $1`, [request.member.id]);
    return { ...member(row), ...progress(row) };
  });

  app.get('/levels', async () => {
    const { rows } = await db.query('SELECT level, minimum_xp FROM timero.levels ORDER BY level');
    return { levels: rows.map(row => ({ level: row.level, minimumXp: Number(row.minimum_xp) })) };
  });

  app.get('/departments', async () => {
    const { rows } = await db.query('SELECT code, name FROM timero.departments ORDER BY id');
    return { departments: rows };
  });

  app.get('/departments/:code/members', { schema: {
    params: object({ code: department }), querystring: object(page, []),
  } }, async request => {
    const { rows } = await db.query(`${lookup}
      WHERE department_code = $1 ORDER BY lower(public_id), public_id LIMIT $2 OFFSET $3`,
    [request.params.code, request.query.limit, request.query.offset]);
    return { members: rows.map(directoryRow) };
  });

  app.get('/members/search', { schema: { querystring: object({ q: publicId, ...page }, ['q']) } }, async request => {
    const query = request.query.q.trim();
    if (!query) throw new ApiError(400, 'invalid_request', 'Enter a public member ID.');
    const prefix = query.replace(/[\\%_]/g, char => `\\${char}`) + '%';
    const { rows } = await db.query(`${lookup}
      WHERE lower(public_id) LIKE lower($1)
      ORDER BY (lower(public_id) = lower($2)) DESC, lower(public_id), public_id LIMIT $3 OFFSET $4`,
    [prefix, query, request.query.limit, request.query.offset]);
    return { members: rows.map(directoryRow) };
  });

  app.get('/worlds/:publicId', { schema: { params: object({ publicId }) } },
    request => transaction(db, async client => {
      const { rows: [target] } = await client.query(`
        SELECT d.*, p.saved_seconds, p.level FROM timero.member_profiles AS d
        JOIN timero.member_progress AS p USING (member_id)
        WHERE lower(public_id) = lower($1)`, [request.params.publicId]);
      if (!target) throw notFound();
      const owner = target.member_id === request.member.id;
      const equipped = await client.query(`
        SELECT * FROM timero.world_equipped_assets WHERE world_member_id = $1 ORDER BY kind`, [target.member_id]);
      const placed = await client.query(`
        SELECT * FROM timero.world_placed_assets WHERE world_member_id = $1 ORDER BY owned_item_id`, [target.member_id]);
      return { owner: member(target), canEdit: owner,
        progress: { savedSeconds: Number(target.saved_seconds), level: target.level },
        appearance: Object.fromEntries(equipped.rows.map(row => [row.kind, asset(row, owner)])),
        decorations: placed.rows.map(row => ({
          ...asset(row, owner), position: [row.position_x, row.position_y, row.position_z],
          rotation: [row.rotation_x, row.rotation_y, row.rotation_z],
        })) };
    }, 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY'));

  app.put('/me/world/decorations/:copyId', { schema: {
    params: copyParam, body: object({ position: vector, rotation: vector }),
  } }, async (request, reply) => {
    const { position, rotation } = request.body;
    try {
      await db.query('SELECT timero.place_decoration($1, $2, $3, $4, $5, $6, $7, $8)',
        [request.member.id, dbId(request.params.copyId), ...position, ...rotation]);
    } catch (error) {
      if (error.code === 'P0002') throw new ApiError(409, 'item_unavailable', 'The copy is unavailable for this operation.');
      throw error;
    }
    return reply.code(204).send();
  });

  app.delete('/me/world/decorations/:copyId', { schema: { params: copyParam } }, async request => {
    const { rows: [row] } = await db.query('SELECT timero.remove_decoration($1, $2) AS removed',
      [request.member.id, dbId(request.params.copyId)]);
    return row;
  });

  app.put('/me/world/equipment/:kind', { schema: {
    params: object({ kind: appearanceKind }),
    body: object({ copyId: { anyOf: [id, { type: 'null' }] } }),
  } }, async (request, reply) => {
    const { copyId } = request.body;
    await db.query('SELECT timero.set_world_equipment($1, $2, $3)',
      [request.member.id, request.params.kind, copyId === null ? null : dbId(copyId)]);
    return reply.code(204).send();
  });
}

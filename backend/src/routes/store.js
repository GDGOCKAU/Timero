import { transaction } from '../db.js';
import { dbId, id, object, page, progress } from '../http.js';

const ownedParams = object({ copyId: id });

function listing(row) {
  return { catalogItemId: row.catalog_item_id, sku: row.sku, name: row.name,
    kind: row.kind, assetKey: row.asset_key };
}

export async function storeRoutes(app, { db }) {
  app.get('/store/catalog', { schema: { querystring: object(page, []) } }, async request => {
    const { rows } = await db.query(`
      SELECT * FROM timero.listed_catalog ORDER BY catalog_item_id LIMIT $1 OFFSET $2`,
    [request.query.limit, request.query.offset]);
    return { items: rows.map(row => ({
      ...listing(row), coinPrice: row.coin_price, minimumLevel: row.minimum_level,
    })) };
  });

  app.get('/store/balance', async request => {
    const { rows: [row] } = await db.query('SELECT * FROM timero.member_progress WHERE member_id = $1',
      [request.member.id]);
    return progress(row);
  });

  app.get('/inventory', { schema: { querystring: object(page, []) } }, async request => {
    const { rows } = await db.query(`
      SELECT * FROM timero.member_inventory WHERE member_id = $1 ORDER BY owned_item_id LIMIT $2 OFFSET $3`,
    [request.member.id, request.query.limit, request.query.offset]);
    return { items: rows.map(row => ({
      ...listing(row), copyId: row.owned_item_id, pricePaid: row.price_paid,
    })) };
  });

  app.post('/store/purchases', { schema: {
    headers: {
      type: 'object', required: ['idempotency-key'],
      properties: { 'idempotency-key': { type: 'string',
        pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' } },
    },
    body: object({ catalogItemId: id, quantity: { type: 'integer', minimum: 1, maximum: 100 } }),
  } }, request => transaction(db, async client => {
    const { rows: [purchase] } = await client.query('SELECT * FROM timero.buy_catalog_item($1, $2, $3, $4)',
      [request.member.id, request.headers['idempotency-key'], dbId(request.body.catalogItemId), request.body.quantity]);
    const { rows: copies } = await client.query(`
      SELECT owned_item_id FROM timero.purchase_copies
      WHERE member_id = $1 AND purchase_id = $2 ORDER BY owned_item_id`, [request.member.id, purchase.id]);
    return { purchaseId: purchase.id, catalogItemId: purchase.catalog_item_id, quantity: purchase.quantity,
      unitPrice: purchase.unit_price, totalPrice: Number(purchase.total_price), purchasedAt: purchase.purchased_at,
      copyIds: copies.map(copy => copy.owned_item_id) };
  }));

  app.post('/inventory/:copyId/resell', { schema: { params: ownedParams } }, async request => {
    const { rows: [row] } = await db.query(
      'SELECT timero.resell_owned_item($1, $2) AS refund', [request.member.id, dbId(request.params.copyId)]);
    return row;
  });
}

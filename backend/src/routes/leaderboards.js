import { isCalendarDate } from '../config.js';
import { ApiError, object, page } from '../http.js';

const scopes = { department: 'department', member: 'member' };

async function calendar(db, launchDate) {
  const { rows: [row] } = await db.query(`
    SELECT current_week::text,
           least(current_week, coalesce($1::date - extract(dow FROM $1::date)::int, week_start, current_week))::text AS first_week
    FROM timero.first_ranked_week
    CROSS JOIN (SELECT timero.study_week_start(now()) AS current_week) AS anchor`, [launchDate]);
  return row;
}

export async function leaderboardRoutes(app, { db, config }) {
  app.get('/leaderboards/weeks', { schema: { querystring: object(page, []) } }, async request => {
    const { current_week: currentWeek, first_week: firstWeek } = await calendar(db, config.launchDate);
    const { rows } = await db.query(`
      SELECT ($1::date - week_number * 7)::text AS week
      FROM generate_series($3::int, least($3::int + $4::int - 1, ($1::date - $2::date) / 7)) AS weeks(week_number)`,
    [currentWeek, firstWeek, request.query.offset, request.query.limit]);
    return { currentWeek, firstWeek, weeks: rows.map(row => row.week) };
  });

  app.get('/leaderboards/:scope', { schema: {
    params: object({ scope: { type: 'string', enum: Object.keys(scopes) } }),
    querystring: object({ period: { type: 'string', enum: ['current', 'week', 'all'], default: 'current' },
      week: { type: 'string', minLength: 10, maxLength: 10 }, ...page }, []),
  } }, async request => {
    const scope = scopes[request.params.scope];
    const { period, week, limit, offset } = request.query;
    let weekStart = null;
    if (period === 'week' ? !week : week !== undefined) {
      throw new ApiError(400, 'invalid_week', 'Provide a week date only with period=week.');
    }
    if (period !== 'all') {
      const bounds = await calendar(db, config.launchDate);
      weekStart = week || bounds.current_week;
      if (!isCalendarDate(weekStart) || new Date(weekStart).getUTCDay() !== 0 ||
        weekStart < bounds.first_week || weekStart > bounds.current_week) {
        throw new ApiError(400, 'invalid_week', 'Choose a Sunday between the first Timero week and the current week.');
      }
    }
    const ranking = `timero.${scope}_${weekStart ? 'weekly' : 'all_time'}_rankings`;
    const from = scope === 'member' ? `${ranking} AS r JOIN timero.member_profiles AS m USING (member_id)` : `${ranking} AS r`;
    const columns = scope === 'member'
      ? 'm.public_id, m.display_name, m.department_code, m.department_name'
      : 'r.department_code, r.department_name';
    const order = scope === 'member' ? 'm.public_id' : 'r.department_code';
    const { rows } = await db.query(`
      SELECT r.rank, r.seconds, ${columns} FROM ${from}
      ${weekStart ? 'WHERE r.week_start = $3' : ''}
      ORDER BY r.rank, ${order} LIMIT $1 OFFSET $2`,
    weekStart ? [limit, offset, weekStart] : [limit, offset]);
    return { scope, period, weekStart, entries: rows.map(row => ({
      rank: Number(row.rank), savedSeconds: Number(row.seconds),
      ...(scope === 'member' ? { publicId: row.public_id, displayName: row.display_name,
        department: { code: row.department_code, name: row.department_name } }
        : { department: { code: row.department_code, name: row.department_name } }),
    })) };
  });
}

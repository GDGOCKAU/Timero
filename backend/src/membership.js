import { ApiError } from './http.js';

const departments = new Set(['tech', 'pr', 'cme', 'media']);
const isText = (value, length) => typeof value === 'string' && value.length > 0 &&
  value.length <= length && value.trim() === value && !value.includes('\0');
const unavailable = () => new ApiError(503, 'membership_unavailable', 'The GDG KAU membership directory is unavailable.');
const ineligible = () => new ApiError(403, 'membership_required', 'An eligible GDG KAU membership is required.');

export function createMembershipDirectory(config) {
  if (!config) return null;
  return async identity => {
    let payload;
    try {
      const response = await fetch(config.url, {
        method: 'POST',
        headers: { authorization: `Bearer ${config.token}`, 'content-type': 'application/json' },
        body: JSON.stringify(identity),
        redirect: 'error',
        signal: AbortSignal.timeout(4000),
      });
      if (response.status === 404) return null;
      if (!response.ok) throw unavailable();
      payload = await response.json();
    } catch {
      throw unavailable();
    }
    if (!Array.isArray(payload?.matches) ||
      payload.matches.some(match => typeof match?.eligible !== 'boolean')) throw unavailable();
    const eligible = payload.matches.filter(match => match.eligible);
    return eligible.length === 1 ? eligible[0] : null;
  };
}

export function memberGuard({ db, clerk, membership, origins }) {
  return async (request, reply) => {
    reply.header('Cache-Control', 'private, no-store');
    if (!clerk) throw new ApiError(503, 'clerk_unconfigured', 'Clerk keys and trusted origins are required.');
    const { origin } = request.headers;
    if (origin && !origins.includes(origin)) {
      throw new ApiError(403, 'origin_forbidden', 'This origin is not authorized.');
    }
    const session = await clerk.verify(request);
    if (!session) throw new ApiError(401, 'unauthenticated', 'A valid Clerk session is required.');
    if (!membership) {
      throw new ApiError(503, 'membership_unconfigured', 'The trusted GDG KAU membership directory is not configured.');
    }

    const { rows: [linked] } = await db.query(
      'SELECT gdg_member_id, display_name FROM timero.linked_members WHERE clerk_user_id = $1', [session.userId]);
    const profile = linked ? null : await clerk.profile(session.userId);
    const club = await membership(linked
      ? { clerkUserId: session.userId, gdgMemberId: linked.gdg_member_id }
      : { clerkUserId: session.userId, verifiedEmail: profile.verifiedEmail });
    if (club?.eligible !== true || (linked && linked.gdg_member_id !== club.gdgMemberId)) throw ineligible();
    if (!isText(club.gdgMemberId, 256) || !isText(club.publicId, 120) ||
      !departments.has(club.departmentCode)) throw unavailable();
    const gdgName = typeof club.displayName === 'string' ? club.displayName.trim() : null;
    const displayName = gdgName || profile?.displayName?.trim() || linked?.display_name;
    if (!isText(displayName, 120)) throw unavailable();
    try {
      const { rows: [row] } = await db.query(
        'SELECT timero.link_clerk_member($1, $2, $3, $4, $5) AS id',
        [session.userId, club.gdgMemberId, club.publicId, club.departmentCode, displayName]);
      request.member = { id: row.id, expiresAt: session.expiresAt };
    } catch (error) {
      if (error.code === '23505') throw ineligible();
      throw error;
    }
  };
}

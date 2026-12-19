import { ApiError } from './http.js';

export async function createClerkAuth(options) {
  if (!options) return null;
  const { createClerkClient } = await import('@clerk/fastify');
  const { publishableKey, secretKey, authorizedParties } = options;
  const client = createClerkClient({ publishableKey, secretKey });

  return {
    async verify(request) {
      const headers = new Headers();
      for (const name of ['authorization', 'origin']) {
        const value = request.headers[name];
        if (typeof value === 'string') headers.set(name, value);
      }
      const cookies = request.headers.cookie?.split(';').map(cookie => cookie.trim()).filter(cookie =>
        /^(__session|__client_uat|__clerk_db_jwt)(_[\w-]+)?=/.test(cookie));
      if (cookies?.length) headers.set('cookie', cookies.join('; '));
      if (!headers.has('authorization') && !headers.has('cookie')) return null;

      // The API handles signed-in state only. Clerk handshake redirects belong to the frontend.
      const input = new Request(authorizedParties[0], { headers, method: request.method });
      let state;
      try {
        state = await client.authenticateRequest(input, { authorizedParties, acceptsToken: 'session_token' });
      } catch {
        throw new ApiError(503, 'clerk_unavailable', 'Clerk session verification is unavailable.');
      }
      const auth = state.toAuth();
      if (!state.isAuthenticated || !auth?.userId || !auth.sessionId) return null;
      if (!authorizedParties.includes(auth.sessionClaims.azp)) return null;
      return { userId: auth.userId, expiresAt: auth.sessionClaims.exp * 1000 };
    },

    async profile(userId) {
      try {
        const user = await client.users.getUser(userId);
        const email = user.emailAddresses.find(address =>
          address.id === user.primaryEmailAddressId && address.verification?.status === 'verified');
        return { verifiedEmail: email?.emailAddress.trim().toLowerCase(),
          displayName: user.fullName || user.username };
      } catch {
        throw new ApiError(503, 'clerk_unavailable', 'The Clerk profile is unavailable.');
      }
    },
  };
}

# Timero backend

Timero uses Node.js 22.13+ and Fastify 5 with PostgreSQL 16+. Clerk supplies the existing GDG KAU session. The GDG KAU directory supplies eligibility and department on every protected request.

## Local setup

Keep migration ownership separate from the runtime login. From the repository root, run the following as the local PostgreSQL administrator and migration owner. Set the usual PostgreSQL connection settings for your machine.

```sh
createdb timero
createuser --pwprompt timero_backend
psql -X -v ON_ERROR_STOP=1 -d timero -f database/migrations/001_schema.sql -f database/migrations/002_study.sql -f database/migrations/003_store_and_push.sql -f backend/migrations/004_backend.sql -f backend/migrations/005_study_space.sql -f backend/migrations/006_study_space_countdown.sql -f backend/migrations/007_study_space_focus_cycles.sql -f backend/migrations/008_study_space_hourly_breaks.sql -f database/seeds/001_reference.sql
psql -X -v ON_ERROR_STOP=1 -v backend_role=timero_backend -d timero -f backend/grants.sql
psql -X -v ON_ERROR_STOP=1 -v backend_role=timero_backend -d timero -f backend/study-space-grants.sql
```

For an existing Timero database, apply any missing migrations in order through 008, then apply the grants scripts as the database owner. Apply the reference seed if it has not been loaded. Use `database/seeds/002_development.sql` only in a development or disposable database to create the local membership fixtures and sample listings for the optional store API. Migration 005 includes the catalog IDs, study requirements and point prices for the Study Space shop. Migration 006 adds countdowns, 007 adds focus modes and scheduled breaks, and 008 adds hourly checkpoints for newly started long timers. See [database/README.md](../database/README.md) for the existing schema and transaction contracts.

```powershell
cd backend
npm.cmd ci
Copy-Item .env.example .env
# Set DATABASE_URL in .env and fill in the integrations you are using.
npm.cmd run dev
# Run without file watching with npm.cmd start.
```

Use `npm` in shells that do not require `npm.cmd`. The root ignore rules exclude `backend/.env`. Environment variables already set in the shell take precedence over values in that file.

| Setting | Value |
| --- | --- |
| `DATABASE_URL` | Runtime role connection URI. Use your PostgreSQL provider's TLS configuration for remote connections. |
| `HOST`, `PORT` | Default `127.0.0.1` and `3000`. |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Matched keys from the **existing** GDG KAU Clerk instance for this environment. The secret remains on the server. |
| `TRUSTED_ORIGINS` | Comma-separated exact browser origins including scheme and port when applicable. Set Timero's origin and any dashboard origin that calls the API. These origins are also used to verify the session token's authorized party. |
| `GDG_MEMBERSHIP_URL`, `GDG_MEMBERSHIP_TOKEN` | Trusted directory lookup URL and its server-to-server bearer credential. HTTPS is required outside loopback development. |
| `TIMERO_LAUNCH_DATE` | Optional calendar date in Riyadh, `YYYY-MM-DD`. History starts with the Sunday of that week. When unset, it starts with the earliest credited week or the current week when there is no credit. |
| `PUSH_VAPID_SUBJECT`, `PUSH_VAPID_PUBLIC_KEY`, `PUSH_VAPID_PRIVATE_KEY` | Optional Web Push contact (`mailto:` or HTTPS) and matching VAPID keys. Set all three to enable delivery. |

`GET /health` checks the process. `GET /ready` checks that PostgreSQL can serve the runtime role. Expiry detection runs with or without push configuration. For multi-instance live updates, use a direct PostgreSQL connection or a session-mode pooler that supports `LISTEN`.

## Clerk and membership handoff

Keep sign-in and account creation on the GDG KAU dashboard. Timero validates a Clerk session token with `@clerk/fastify`, then resolves the stable club identity and refreshes the member's directory profile before running the operation. Clerk user IDs, internal database IDs, and emails stay out of member, island, ranking, and world profiles.

- Same-origin pages can call `fetch('/api/me')` with the Clerk session cookie. Route `/api` to Fastify on the page's origin.
- For a cross-origin API, use the existing Clerk frontend session's `getToken()` and send `Authorization: Bearer <token>`. Browser requests using a bearer token can omit credentials. The page's origin must be in `TRUSTED_ORIGINS`. Fetch a fresh token when reconnecting SSE. [Clerk authenticated requests](https://clerk.com/docs/guides/development/making-requests)
- If the dashboard and Timero use different hostnames, confirm the existing Clerk instance's domain, cookie and frontend session setup. For a separate registrable domain, configure and verify Timero as a Clerk satellite of the GDG KAU primary domain using the same instance and the dashboard's sign-in URL. Verify an existing signed-in member can open Timero and get a token from its own page before calling the API. [Clerk satellite domains](https://clerk.com/docs/guides/dashboard/dns-domains/satellite-domains)

### React frontend

From `frontend/`, run `npm ci`, copy `.env.example` to `.env`, and run `npm run dev`. Set `VITE_CLERK_PUBLISHABLE_KEY` to the backend's publishable key, and set `VITE_CLERK_SIGN_IN_URL` to the primary site's sign-in URL if needed by the Clerk configuration. For a configured Clerk satellite, also set `VITE_CLERK_IS_SATELLITE=true` and `VITE_CLERK_DOMAIN` to Timero's frontend domain. Keep backend secrets out of the frontend environment.

The React app uses `getToken()` and sends a bearer token through the Vite `/api` proxy in local development. The proxy defaults to `http://127.0.0.1:3000`. Override it with `TIMERO_DEV_API_TARGET` when you use another local backend port. For production, keep the API on the same origin under `/api` or set `VITE_TIMERO_API_URL` to the API origin before building. Set the backend's `TRUSTED_ORIGINS` to include the origin serving the React app.

The React app has a timer and a leaderboard. **Timer** accepts presets and custom durations. **Pomodoro** uses 25 minutes of focus and a 5-minute break. **Deep Focus** uses 50 minutes of focus and a 10-minute break. A break is offered after the full focus duration and begins when the member chooses to start it. The member can pause or resume focus and scheduled breaks, including after reload or from another device. **Continue** saves the completed focus round and starts the next one in the same program. **End session** after the break saves the round and returns to setup. An early end offers **Save session** and **Discard**.

Study points are awarded on save at one point per complete 25 minutes of active focus per session. Breaks do not add study time or points. **Break** in the timer setup is a separate browser-local 5- or 10-minute countdown that also works for guests. The leaderboard reads the server's saved member and department totals for the selected period. The Shop, worlds, levels and inventory endpoints remain available for future frontend use.

New regular timers set for at least two hours pause at each completed hour of active focus before the end. The member can continue the same session or take a five-minute break and then continue. PostgreSQL freezes the remaining focus time at the checkpoint even if the member returns later. Time paused, on break, or waiting for a choice does not add study time.

The Timer and Leaderboard screens use these protected endpoints:

| Method and path | Purpose |
| --- | --- |
| `GET /api/study-space?zone=Asia%2FRiyadh` | Current session, member directory, today and streak stats, point balance, inventory, and current daily, weekly, monthly and overall standings. The browser sends its time zone. |
| `POST /api/study-space/timer/start` | Start a countdown with 1–21600 whole seconds, for example `{"seconds":600,"mode":"timer"}`. Omitting `mode` defaults to `timer`. `pomodoro` takes 1500 seconds and `deep` takes 3000. Returns the current session if one already exists. |
| `POST /api/study-space/timer/:sessionId/:action` | Pause, resume, end, save, or discard. End and natural expiry freeze study time. Repeated saves return the same saved result. |
| `POST /api/study-space/timer/:sessionId/break/:action` | Start, pause, or resume a scheduled break once the full focus duration has elapsed. |
| `POST /api/study-space/timer/:sessionId/continue` | After the break expires, atomically save focus and start the next round. Retrying returns the same next round while it is active. |
| `POST /api/study-space/timer/:sessionId/checkpoint/:action` | Use `start`, `pause`, or `resume` for the hourly break, or `continue` to resume the same focus session. Send the current checkpoint as `{"elapsedMs":3600000}`. |

The current session includes `mode`, `plannedMs`, and an optional `break` with a `ready`, `running`, `paused`, or `completed` status. `checkpointAt` is the next hourly pause while focus is running, and `checkpoint.elapsedMs` identifies a paused checkpoint. `serverNow` from the overview and the focus or break deadline drive the countdowns.

Other Study Space endpoints:

| Method and path | Purpose |
| --- | --- |
| `POST /api/study-space/purchases` | Buy or claim the displayed item with `{"itemId":"tree"}`. Original shop entries are owned once per member. |
| `PUT /api/study-space/title` | Equip an owned title with `{"itemId":"title-focus"}` or pass `null` to clear it. |
| `PUT /api/study-space/placements/:itemId` | Place or move a decoration to an existing plot with `{"plotId":"west"}`. |
| `GET /api/study-space/worlds/:member` | Read the displayed items for a visited member, using their public ID. |

### Manual browser test without Clerk

Create a local database named `timero_isolated`, apply migrations 001–008, both seeds and both grants scripts there, and point `backend/.env`'s `DATABASE_URL` to that database. Install dependencies in both packages. From `frontend/`, run `npm run test:isolated` and open `http://127.0.0.1:5174/study/timer`.

This test runner starts a separate loopback-only frontend and Fastify server, uses the seeded `dev-tech` member, and saves test progress in `timero_isolated`. It accepts only a loopback PostgreSQL URL for that database. Set `TIMERO_ISOLATED_PORT` when `5174` is already in use. The runner works without Clerk, GDG directory, or Web Push settings. The normal run and build commands continue to use the Clerk entry point.

Point `GDG_MEMBERSHIP_URL` to a GDG-owned adapter for the following contract. The repository does not contain the club directory's schema or API.

1. Timero sends a JSON `POST` with `Authorization: Bearer <GDG_MEMBERSHIP_TOKEN>`. On a first visit the body is `{"clerkUserId":"user_…","verifiedEmail":"member@example.org"}`. The email field is omitted if the verified Clerk profile has no verified primary email. Resolve by an existing trusted Clerk-to-GDG mapping if available. Otherwise return all candidates matching the verified email case-insensitively so Timero can reject ambiguous eligible matches. Treat an absent email as unavailable for matching.
2. After linking, Timero sends `{"clerkUserId":"user_…","gdgMemberId":"stable-gdg-id"}`. Resolve just that stable GDG ID and check current eligibility. Preserve the ID if email, public name, or department changes.
3. Respond with an HTTP 200 JSON object containing `matches`. Each eligible entry has the structure below. Use department codes `tech`, `pr`, `cme`, and `media`. Return `matches: []` or HTTP 404 for no membership, or include `eligible: false` for an ineligible match. Timero grants access only when one eligible record matches. Use globally unique case-insensitive public IDs of up to 120 characters. Send a display name of up to 120 characters. The trusted Clerk profile can provide a fallback on first link.

```json
{
  "matches": [{
    "gdgMemberId": "stable-gdg-id",
    "publicId": "devu-nameplate",
    "displayName": "Member Name",
    "departmentCode": "tech",
    "eligible": true
  }]
}
```

The database enforces one link per Clerk user and per GDG member, including conflicting first visits. With Clerk configured, missing or invalid sessions get `401`. A session without eligible membership gets `403`. Missing keys, origins, or directory configuration keeps access closed with a named `503` error.

## Additional API

The routes below use the authenticated member. Resource IDs such as timer, catalog, copy, and subscription IDs are decimal strings in JSON and paths. The directory and public world paths use the member's **public ID**. Lists with `limit` and `offset` default to 50 results and cap `limit` at 100. Errors contain `{"error":{"code":"…","message":"…"}}`.

| Method and path | Request and result |
| --- | --- |
| `GET /api/me`, `GET /api/levels` | Timero profile, current department and progress, or the database's level thresholds. |
| `POST /api/timer/start` | `{"plannedSeconds":600}` for 10 minutes. Use 1800 or 3000 for the other presets or 1–21600 whole seconds for custom. Returns the existing active or pending timer when present. |
| `GET /api/timer/current` | `{serverNow, session}` with `session: null` after resolution. |
| `POST /api/timer/:sessionId/pause`, `/resume`, `/end` | No body. End or natural expiry freezes study time in `pending`. |
| `POST /api/timer/:sessionId/save`, `/discard` | No body. Save returns the frozen session and awards. Discard returns `{discarded}`. Save is idempotent. If Discard won, Save returns `404`. If Save won, Discard returns `{discarded:false}`. Use `GET /api/me` to refresh totals. |
| `GET /api/timer/events` | SSE with an initial `snapshot` event and later `timer` events indicating a committed change. |
| `GET /api/leaderboards/member`, `/department` | `period=current`, `period=all`, or `period=week&week=YYYY-MM-DD`. Historical dates select a Sunday in Riyadh. Add `limit` and `offset` for pagination. |
| `GET /api/leaderboards/weeks` | Current and first week plus a paginated list of week dates, including weeks with no credit. |
| `GET /api/store/catalog`, `/balance`, `GET /api/inventory` | Listings and optional level gates, wallet and progress, or individual available copies. Catalog and inventory support pagination. |
| `POST /api/store/purchases` | Set the `Idempotency-Key` header to a UUID. Body `{"catalogItemId":"4","quantity":4}`. Reuse the same UUID and body through retries to receive the same receipt and copy IDs. Quantity can be 1–100. |
| `POST /api/inventory/:copyId/resell` | Refund the price originally paid. Retries return the same refund. Remove placed or equipped copies before resale. |
| `GET /api/departments`, `GET /api/departments/:code/members` | Four islands and their paginated member lists with DEVU appearance assets. |
| `GET /api/members/search?q=PUBLIC_ID` | Case-insensitive public ID prefix search with exact matches first. |
| `GET /api/worlds/:publicId` | Member nameplate, level and total study time, appearance assets, and placed decorations. The owner also receives copy IDs and `canEdit: true`. |
| `PUT /api/me/world/decorations/:copyId` | Place or move one copy with `{"position":[1,0,2],"rotation":[0,1.57,0]}`. Vectors are XYZ and rotation is in radians. |
| `DELETE /api/me/world/decorations/:copyId` | Return a placed copy to inventory. |
| `PUT /api/me/world/equipment/:kind` | Set `skin`, `clothing`, or `appearance` with `{"copyId":"15"}`. Pass `{"copyId":null}` to clear that slot. |
| `GET /api/push/config` | Push availability and the public VAPID key. |
| `POST /api/push/subscriptions` | `{deviceId, endpoint, keys:{p256dh,auth}}` from the device's browser subscription. Returns `{subscriptionId}`. |
| `DELETE /api/push/subscriptions/:subscriptionId` | Unregister the authenticated member's subscription. |

`serverNow` and `expectedEndAt` are ISO timestamps. Use their difference to set the running countdown against a monotonic client clock. A paused session has `expectedEndAt: null` and a frozen `remainingMs`. Pending and saved sessions have a frozen integer `elapsedSeconds` and `remainingMs: 0`. Saved study counts toward the week in which each active interval occurred, using Riyadh Sunday midnight. A session retains its Start department for historical department credit.

For SSE, use streaming `fetch` with an `Authorization` header for cross-origin requests, or the same-origin session cookie. Parse SSE frames until EOF. Apply the initial `snapshot` and request `/api/timer/current` on a `timer` event. Reconnect with a refreshed Clerk token and use the new snapshot as the source of truth. Streams close by the verified token's expiry or after 60 seconds, whichever comes first. PostgreSQL delivers the member-scoped invalidations after commit, including Save and Discard. Disable response buffering for this route at the reverse proxy.

## Browser push

Run `npx web-push generate-vapid-keys` inside `backend` and configure the three VAPID settings. Keep the keys stable across servers and restarts. The future frontend should register a service worker on Timero's HTTPS origin (localhost also works for development), ask the member for permission, and call `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` with the public key decoded into a byte array. Use `PushSubscription.toJSON()` to supply the endpoint and keys to Timero and keep a stable device ID per browser. Unregister from the API and unsubscribe the browser before switching accounts on the same device. [Web Push library and browser subscription setup](https://www.npmjs.com/package/web-push)

The service worker should handle `push`, parse the JSON, and call `self.registration.showNotification(title, { body, tag })` inside `event.waitUntil()`. Match `type === 'timer_completed'`, reuse the supplied tag to collapse retries, and open Timero on notification click. Test on a supported browser with its tab closed and the backend still running.


The server checks deadlines every second. Natural expiry enqueues one notification per subscribed device. The workers coordinate sends through PostgreSQL, retry transient provider failures, and record provider acceptance. A process interruption after provider acceptance and before database acknowledgement can produce a repeat delivery. Push topics and browser tags coalesce those retries. Push delivery leaves the session pending for the member's decision. Discard follows the existing database contract and removes that session's undelivered outbox rows.

## Terminal, Postman, and local tests

In PowerShell, run these from a terminal while the service is running. Obtain `TIMERO_SESSION_TOKEN` using `getToken()` from your existing signed-in GDG KAU Clerk frontend. Use a fresh token and keep it out of shared logs.

```powershell
$timeroApi = 'http://localhost:3000'
curl.exe -i "$timeroApi/health"
curl.exe -i "$timeroApi/ready"
curl.exe -i "$timeroApi/api/me"
$timeroAuth = @{ Authorization = "Bearer $env:TIMERO_SESSION_TOKEN" }
Invoke-RestMethod "$timeroApi/api/me" -Headers $timeroAuth
Invoke-RestMethod "$timeroApi/api/timer/start" -Method Post -Headers $timeroAuth -ContentType 'application/json' -Body '{"plannedSeconds":600}'
curl.exe -N -H "Authorization: Bearer $env:TIMERO_SESSION_TOKEN" "$timeroApi/api/timer/events"
```

In Postman, set **Bearer Token** authentication for `/api` requests. Use raw JSON for routes with a body. For a purchase, add `Idempotency-Key` as a header and resend the exact request to verify the replay. For timer actions without a body, leave the request body empty.

For local integration tests, prepare a disposable database with migrations 001–008, both seeds, and both grants scripts. Set `TEST_DATABASE_URL` to its backend-role URI and `TEST_OWNER_DATABASE_URL` to the same database's owner URI for writing historical fixtures. Run `npm test` in `backend`. With the test URIs unset, the standalone health and authentication checks still run. Run the existing SQL and Python suites as the schema owner as shown in [database/README.md](../database/README.md). The local API suite uses fixture identities and a fixture push provider. For live sign-in verification, supply the environment's GDG Clerk keys, member directory URL and token, and a real existing member session.

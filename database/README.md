# Timero database

## Local setup

Use PostgreSQL 16 or newer and `psql`. The database uses built-in PostgreSQL features. From the repository root, run these commands with a local role that can create a disposable database. `psql` and `createdb` use the usual libpq connection settings (`PGHOST`, `PGPORT`, `PGUSER`) when needed.

```sh
createdb timero_test
psql -X -v ON_ERROR_STOP=1 -d timero_test -f database/migrations/001_schema.sql -f database/migrations/002_study.sql -f database/migrations/003_store_and_push.sql -f database/seeds/001_reference.sql
```

Run each migration once in filename order. `001_schema.sql` creates the tables and constraints, `002_study.sql` adds the lifecycle, progress, and ranking routines, and `003_store_and_push.sql` adds the store, world, and notification routines. Run `001_reference.sql` after the migrations in every environment. It inserts Tech, PR, CME, Media, and the 20 editable level thresholds. Level 1 starts at zero XP, Level 2 requires 60 XP, and each next upgrade costs 30 XP more than the preceding upgrade. When editing thresholds, keep them strictly increasing by level and retain all 20 rows. Reapplying the reference seed preserves edits to existing rows.

Load sample members, DEVU items, trees, and lights only in local development. Prices in this seed are examples for a wallet that earns 36 coins per saved hour.

```sh
psql -X -v ON_ERROR_STOP=1 -d timero_test -f database/seeds/002_development.sql
```

Run the two suites as the schema owner against a disposable database. The SQL suite rolls back its fixtures. The Python 3 runner uses independent `psql` connections, confirms that competing requests wait on a database lock, and commits its fixtures. Both suites work with the required reference seed alone.

```sh
psql -X -v ON_ERROR_STOP=1 -d timero_test -f database/tests/database.sql
python database/tests/concurrency.py timero_test
dropdb timero_test
```

## Data model

| Data | Relationships and rules |
| --- | --- |
| `departments`, `members`, `worlds` | Each member has a unique, opaque GDG KAU member ID, a case-insensitive unique public ID, a current department, and one personal world created by `sync_member`. GDG KAU retains the email-to-member mapping. The Timero directory exposes public IDs and current departments for search, nameplates, and the four shared islands. |
| `study_sessions`, `study_intervals` | A session belongs to one member and snapshots their department at Start. A partial unique index limits each member to one running, paused, or pending session. A second partial unique index limits each session to one open interval. Lifecycle routines keep intervals ordered and freeze the duration at completion. |
| `members`, `levels`, `coin_movements` | The member row tracks cumulative saved seconds and the wallet balance. XP is generated from saved seconds and `member_progress` derives the level. Each positive study reward, debit, and resale refund links to its source, with a unique ledger record per source and a nonnegative wallet constraint. |
| `catalog_items`, `purchases`, `owned_items` | Each listing has a kind, an asset key, a price, and an optional level gate. Each purchase has a member-scoped UUID and a price snapshot. Each granted copy references its purchase, member, listing, and original unit price. Sold rows retain the purchase and refund history. |
| `world_equipment`, `world_placements` | A world can equip one copy per appearance kind (`skin`, `clothing`, `appearance`). A decoration placement holds position and Euler rotation XYZ values. Foreign keys require live copies of the correct kind and from the world owner. A decoration copy has at most one placement. Assets and the rendering convention for transforms belong to the application. |
| `member_weekly_study`, `department_weekly_study` | Both materialize saved time per Riyadh week and index `(week_start, seconds DESC, ...)` for ranking queries. The member's lifetime counter drives member all-time rankings. Summing weekly department totals produces department lifetime rankings. |
| `push_subscriptions`, `completion_notifications` | Each member/device has one current subscription and a push endpoint is unique across accounts. The outbox has one row per naturally completed session and subscribed device. Removing an unconfirmed session or unregistering a subscription cascades to its outbox rows. |

## Backend transaction rules

Call the `timero` routines as a trusted server role using bound parameters. Use one short `READ COMMITTED` transaction per request. Member mutations lock the member row before examining or changing state. Keep one member per transaction for ordinary requests. Commit the result before returning a success response or initiating side effects. At stronger isolation levels, retry a serialization failure by restarting the whole transaction. The service must verify the GDG KAU handoff and obtain the actor's internal member ID through `sync_member` before issuing member operations. Use the authenticated actor ID for mutations and private reads. A visitor may choose another member only for public directory, ranking, and world reads.

### Timer and rankings

- Call `start_study_session(member_id, planned_seconds)` for Start. It returns the member's existing current session if one exists, even if it is already pending. Planned duration is a positive integer in seconds. The caller can choose UI presets and duration limits later.
- Call `current_study_session(member_id)` to reconnect and `change_study_session(member_id, session_id, action)` with `pause`, `resume`, or `end` to control the timer. Use returned server state and the running deadline for display. The read can write because it settles a timer that has elapsed. Opening and closing intervals uses the server clock. Pause removes the deadline, and Resume uses the exact remaining active time. Disconnecting leaves the timer running. A due session closes at its original deadline even if detected later. Early End closes at the server's current time, with paused time excluded. Final duration is the floor of total active seconds for the session.
- Call `save_study_session(member_id, session_id)` to commit the frozen session, member totals, wallet ledger, and weekly totals atomically. For a retry, use the same session ID, and the routine returns the original saved result. XP is the increase in `floor(lifetime saved seconds / 60)`. Coins are three times the increase in `floor(lifetime saved seconds / 300)`. Coins continue accruing after Level 20. `discard_study_session(member_id, session_id)` returns `true` only when it deletes a pending session. If Save won, Discard returns `false`. If Discard won, Save raises `P0002`. Save and Discard also recognize a timer that elapsed before the request.
- Query `member_weekly_rankings` or `department_weekly_rankings` with `WHERE week_start = ...`. Use `timero.study_week_start(now())` for the current week, or pass a historical Sunday date. For example, an interval from Saturday 23:50 to Sunday 00:20 credits 600 seconds to the earlier week and 1,200 to the new week, regardless of Save time. Where fractional seconds cross weeks, cumulative rounding credits each whole second in the week in which it is reached. Rankings give equal scores the same rank. For display, order by `rank` and then by member ID or department code. Weekly rankings include entries with credited study time. All-time views include members and departments with zero study time.
- Administrators can run `CALL timero.rebuild_weekly_study()` to regenerate both weekly tables from saved sessions and active intervals. The rebuild waits for ongoing member writes and blocks incoming ones while it runs. Use saved history to reconcile lifetime seconds and the coin ledger to reconcile balances.

Read a routine's composite result with `SELECT * FROM timero.start_study_session(...)` or the equivalent parameterized query. `current_study_session` returns a null composite when the member has no current session. In that case all output fields, including `id`, are null.

### Store and worlds

- Call `buy_catalog_item(member_id, request_id, catalog_item_id, quantity)` once per purchase. Generate the UUID at the start of the request and reuse it with the same listing and quantity on retry. The routine checks the listing, level gate, and available balance before creating one purchase, one debit, and one owned copy per unit. Read `purchase_copies` by authenticated member and returned purchase ID for the receipt. `member_inventory` returns live, unequipped, unplaced copies.
- Read `world_equipped_assets` and `world_placed_assets` by the selected world owner's member ID. These views and `member_directory` can also furnish DEVU appearances for the shared islands. Resolve exact public ID search with `lower(public_id) = lower($1)`. For prefix search, pass an escaped lowercase `LIKE` prefix followed by `%`.
- Call `set_world_equipment` with an appearance kind and a copy ID, or pass null for the copy to clear that slot. Call `place_decoration` with a copy ID and the six transform components. Calling it again for the same copy in the same world updates its transform. Call `remove_decoration` to release that copy to inventory. Only unplaced, unequipped copies can be resold. `resell_owned_item` refunds the original paid price and returns the same refund amount on retry.

### Completion notifications

Register and unregister subscriptions with `register_push_subscription` and `unregister_push_subscription`. Use a stable device identifier for the registration. Unregister a browser subscription from the previous account before reusing its endpoint with a different account. A future worker can poll `running_study_deadlines` for `expected_end_at <= clock_timestamp()` and call `current_study_session` for each due member to enqueue notifications. Read `pending_completion_notifications` to find deliveries and call `mark_completion_delivered` after successful delivery. Use `(session_id, subscription_id)` as the delivery key. The unique outbox key deduplicates enqueuing and acknowledgement. Coordinate worker claims and delivery retries separately when implementing Web Push.

### Database access

Keep migration ownership separate from the backend login. All write routines exposed to the service run with the migration owner's privileges and a fixed search path. The schema and routines have no grants to `PUBLIC`. Give the backend access to the routine and view allowlists, and keep it out of the owner role. For example, after creating a `timero_backend` role, the owner can grant:

```sql
GRANT USAGE ON SCHEMA timero TO timero_backend;

GRANT EXECUTE ON FUNCTION
    timero.sync_member(text, text, text),
    timero.start_study_session(bigint, integer), timero.current_study_session(bigint),
    timero.change_study_session(bigint, bigint, timero.study_action),
    timero.save_study_session(bigint, bigint), timero.discard_study_session(bigint, bigint),
    timero.study_week_start(timestamptz),
    timero.buy_catalog_item(bigint, uuid, bigint, integer),
    timero.set_world_equipment(bigint, timero.item_kind, bigint),
    timero.place_decoration(bigint, bigint, double precision, double precision, double precision,
                           double precision, double precision, double precision),
    timero.remove_decoration(bigint, bigint), timero.resell_owned_item(bigint, bigint),
    timero.register_push_subscription(bigint, text, text, text, text),
    timero.unregister_push_subscription(bigint, bigint)
TO timero_backend;

GRANT SELECT ON timero.departments, timero.member_directory, timero.member_progress,
    timero.member_weekly_rankings, timero.department_weekly_rankings,
    timero.member_all_time_rankings, timero.department_all_time_rankings,
    timero.listed_catalog, timero.member_inventory, timero.purchase_copies,
    timero.world_equipped_assets, timero.world_placed_assets
TO timero_backend;
```

Grant the notification worker `USAGE` on `timero`, `SELECT` on `running_study_deadlines` and `pending_completion_notifications`, and `EXECUTE` on `current_study_session(bigint)` and `mark_completion_delivered(bigint, bigint)`. The delivery view contains private push endpoints and keys. Clients visit through backend endpoints, where the backend filters member-private data and determines whose world can be changed. Database constraints enforce the ownership and item-kind relationships even if a caller passes an invalid copy ID.

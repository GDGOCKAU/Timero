-- Run in psql as the migration owner with -v backend_role=timero_backend.
BEGIN;

GRANT USAGE ON SCHEMA timero TO :"backend_role";

GRANT SELECT ON timero.departments, timero.levels, timero.member_profiles,
    timero.linked_members, timero.member_progress, timero.paused_study_remaining,
    timero.first_ranked_week, timero.member_weekly_rankings, timero.department_weekly_rankings,
    timero.member_all_time_rankings, timero.department_all_time_rankings,
    timero.listed_catalog, timero.member_inventory, timero.purchase_copies,
    timero.world_equipped_assets, timero.world_placed_assets, timero.running_study_deadlines,
    timero.pending_completion_notifications
TO :"backend_role";

GRANT EXECUTE ON FUNCTION
    timero.link_clerk_member(text, text, text, text, text),
    timero.start_study_session(bigint, integer),
    timero.current_study_session(bigint),
    timero.change_study_session(bigint, bigint, timero.study_action),
    timero.save_study_session(bigint, bigint),
    timero.discard_study_session(bigint, bigint),
    timero.study_week_start(timestamptz),
    timero.buy_catalog_item(bigint, uuid, bigint, integer),
    timero.set_world_equipment(bigint, timero.item_kind, bigint),
    timero.place_decoration(bigint, bigint, double precision, double precision, double precision,
                           double precision, double precision, double precision),
    timero.remove_decoration(bigint, bigint),
    timero.resell_owned_item(bigint, bigint),
    timero.register_push_subscription(bigint, text, text, text, text),
    timero.unregister_push_subscription(bigint, bigint),
    timero.mark_completion_delivered(bigint, bigint),
    timero.record_push_failure(bigint, bigint, boolean)
TO :"backend_role";

COMMIT;

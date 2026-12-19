-- Run as the owner after migration 008 with -v backend_role=timero_backend.
BEGIN;
GRANT SELECT ON timero.study_space_sessions, timero.study_space_items TO :"backend_role";
GRANT EXECUTE ON FUNCTION
    timero.start_study_space_session(bigint), timero.stop_study_space_session(bigint, bigint),
    timero.settle_study_space_timer(bigint), timero.start_study_space_timer(bigint, integer),
    timero.start_study_space_timer(bigint, integer, text), timero.change_study_space_break(bigint, bigint, text),
    timero.continue_study_space_cycle(bigint, bigint),
    timero.change_study_space_checkpoint(bigint, bigint, bigint, text),
    timero.change_study_space_timer(bigint, bigint, text),
    timero.buy_study_space_item(bigint, text), timero.equip_study_space_title(bigint, text),
    timero.place_study_space_item(bigint, text, text)
TO :"backend_role";
COMMIT;

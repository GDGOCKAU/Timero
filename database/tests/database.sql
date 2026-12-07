\set ON_ERROR_STOP on
BEGIN;
SET LOCAL search_path = timero, pg_catalog;
SET LOCAL TIME ZONE 'America/New_York';

CREATE FUNCTION pg_temp.expect(p_condition boolean, p_message text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    IF p_condition IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'Test failed: %', p_message;
    END IF;
END;
$$;

-- Use real timestamps at fixed offsets from Sunday midnight for historical cases.
CREATE FUNCTION pg_temp.pending_session(p_member_id bigint, p_start timestamptz, p_duration integer)
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
    v_id bigint;
    v_end timestamptz := p_start + make_interval(secs => p_duration);
BEGIN
    INSERT INTO study_sessions (member_id, department_id, planned_seconds, status, started_at, completed_at, elapsed_seconds)
    SELECT p_member_id, department_id, p_duration, 'pending', p_start, v_end, p_duration
    FROM members WHERE id = p_member_id RETURNING id INTO STRICT v_id;
    INSERT INTO study_intervals (session_id, started_at, ended_at) VALUES (v_id, p_start, v_end);
    RETURN v_id;
END;
$$;

DO $$
DECLARE
    v_member bigint := sync_member('test-timer-member', 'test-timer', 'tech');
    v_other bigint := sync_member('test-timer-visitor', 'test-visitor', 'media');
    v_session study_sessions;
    v_start timestamptz;
    v_deadline timestamptz;
    v_subscription bigint;
BEGIN
    PERFORM pg_temp.expect((SELECT array_agg(name ORDER BY code) FROM departments) = ARRAY['CME','Media','PR','Tech'], 'reference departments');
    PERFORM pg_temp.expect((SELECT array_agg(minimum_xp ORDER BY level) FROM levels) =
        ARRAY[0,60,150,270,420,600,810,1050,1320,1620,1950,2310,2700,3120,3570,4050,4560,5100,5670,6270]::bigint[], 'level thresholds');
    PERFORM pg_temp.expect((SELECT level FROM member_progress WHERE member_id = v_member) = 1, 'initial level');
    PERFORM pg_temp.expect((SELECT count(*) FROM worlds WHERE member_id = v_member) = 1, 'automatic world');
    PERFORM pg_temp.expect((current_study_session(v_member)).id IS NULL, 'no current session at sign-up');
    v_subscription := register_push_subscription(v_member, 'phone', 'https://example.invalid/push/one', 'test-key', 'test-secret');
    PERFORM register_push_subscription(v_member, 'laptop', 'https://example.invalid/push/two', 'test-key', 'test-secret');
    PERFORM register_push_subscription(v_other, 'phone', 'https://example.invalid/push/other', 'test-key', 'test-secret');

    v_session := start_study_session(v_member, 3700);
    PERFORM pg_temp.expect((start_study_session(v_member, 200)).id = v_session.id, 'shared session across devices');
    PERFORM pg_temp.expect((current_study_session(v_member)).id = v_session.id, 'running session survives reconnect');
    v_session := change_study_session(v_member, v_session.id, 'pause');
    PERFORM pg_temp.expect(v_session.status = 'paused' AND v_session.expected_end_at IS NULL, 'pause clears deadline');
    PERFORM pg_temp.expect((SELECT count(*) FROM study_intervals WHERE session_id = v_session.id AND ended_at IS NULL) = 0, 'pause closes interval');
    PERFORM pg_temp.expect((start_study_session(v_member, 200)).id = v_session.id, 'paused session blocks another start');

    -- Model an exact 10.25 seconds before pausing, then resume through the public API.
    v_start := v_session.started_at - interval '1 minute';
    UPDATE study_intervals SET started_at = v_start, ended_at = v_start + interval '10.25 seconds'
    WHERE session_id = v_session.id;
    UPDATE study_sessions SET started_at = v_start WHERE id = v_session.id;
    v_session := change_study_session(v_member, v_session.id, 'resume');
    PERFORM pg_temp.expect(v_session.status = 'running', 'resume runs');
    PERFORM pg_temp.expect((SELECT extract(epoch FROM v_session.expected_end_at - started_at)
        FROM study_intervals WHERE session_id = v_session.id AND ended_at IS NULL) = 3689.75, 'resume preserves fractions of a second');
    PERFORM pg_temp.expect((SELECT count(*) FROM study_intervals WHERE session_id = v_session.id) = 2, 'resume adds a second interval');

    -- Simulate checking the timer after its deadline while preserving its exact remaining time.
    v_deadline := clock_timestamp() - interval '1 second';
    UPDATE study_sessions SET started_at = v_deadline - interval '2 hours', expected_end_at = v_deadline WHERE id = v_session.id;
    UPDATE study_intervals SET started_at = v_deadline - interval '2 hours', ended_at = v_deadline - interval '2 hours' + interval '10.25 seconds'
    WHERE session_id = v_session.id AND ended_at IS NOT NULL;
    UPDATE study_intervals SET started_at = v_deadline - interval '3689.75 seconds'
    WHERE session_id = v_session.id AND ended_at IS NULL;
    PERFORM pg_temp.expect((SELECT count(*) FROM running_study_deadlines WHERE session_id = v_session.id AND expected_end_at < clock_timestamp()) = 1, 'worker can find due session');
    v_session := current_study_session(v_member);
    PERFORM pg_temp.expect(v_session.status = 'pending' AND v_session.completed_at = v_deadline AND v_session.elapsed_seconds = 3700, 'elapsed session freezes at deadline');
    PERFORM pg_temp.expect((start_study_session(v_member, 200)).id = v_session.id, 'pending session blocks another start');
    PERFORM pg_temp.expect((SELECT count(*) FROM completion_notifications WHERE session_id = v_session.id) = 2, 'one notification per subscribed device of the member');
    PERFORM pg_temp.expect(mark_completion_delivered(v_session.id, v_subscription), 'mark delivery');
    PERFORM pg_temp.expect(NOT mark_completion_delivered(v_session.id, v_subscription), 'retry leaves original delivery');
    PERFORM pg_temp.expect((SELECT count(*) FROM pending_completion_notifications WHERE session_id = v_session.id) = 1, 'outbox excludes delivered row');
    PERFORM pg_temp.expect(discard_study_session(v_member, v_session.id), 'discard pending session');
    PERFORM pg_temp.expect(NOT EXISTS (SELECT FROM study_sessions WHERE id = v_session.id), 'discard deletes pending session');
    PERFORM pg_temp.expect(NOT EXISTS (SELECT FROM study_intervals WHERE session_id = v_session.id), 'discard deletes intervals');
    PERFORM pg_temp.expect(NOT EXISTS (SELECT FROM completion_notifications WHERE session_id = v_session.id), 'discard cancels outstanding notifications');
    PERFORM pg_temp.expect(unregister_push_subscription(v_member, v_subscription), 'unregister push device');

    v_session := start_study_session(v_member, 3600);
    v_session := change_study_session(v_member, v_session.id, 'end');
    PERFORM pg_temp.expect(v_session.status = 'pending' AND (SELECT ended_at = v_session.completed_at
        AND v_session.elapsed_seconds = floor(extract(epoch FROM ended_at - started_at))
        FROM study_intervals WHERE session_id = v_session.id), 'end closes a running interval and freezes its duration');
    PERFORM discard_study_session(v_member, v_session.id);

    v_session := start_study_session(v_member, 3600);
    v_session := change_study_session(v_member, v_session.id, 'pause');
    UPDATE study_sessions SET started_at = completed_start.start_at
    FROM (SELECT clock_timestamp() - interval '31 minutes' AS start_at) AS completed_start
    WHERE id = v_session.id RETURNING started_at INTO v_start;
    UPDATE study_intervals SET started_at = v_start, ended_at = v_start + interval '1805.75 seconds'
    WHERE session_id = v_session.id;
    v_session := change_study_session(v_member, v_session.id, 'end');
    PERFORM pg_temp.expect(v_session.status = 'pending' AND v_session.elapsed_seconds = 1805, 'early end freezes 30:05');
    PERFORM pg_temp.expect(NOT EXISTS (SELECT FROM completion_notifications WHERE session_id = v_session.id), 'early end does not queue completion push');
    v_session := save_study_session(v_member, v_session.id);
    PERFORM pg_temp.expect(v_session.xp_awarded = 30 AND v_session.coins_awarded = 18, 'first save awards full increments');

    v_session := save_study_session(v_member, pg_temp.pending_session(v_member, '2026-11-28 20:00+03', 1795));
    PERFORM pg_temp.expect(v_session.xp_awarded = 30 AND v_session.coins_awarded = 18, 'second save uses cumulative remainder');
    PERFORM pg_temp.expect((SELECT (saved_seconds, xp, coin_balance, level) = (3600, 60, 36, 2)
        FROM member_progress WHERE member_id = v_member), '30:05 plus 29:55 earns 60 XP and 36 coins');
    PERFORM pg_temp.expect((SELECT seconds FROM member_weekly_rankings WHERE member_id = v_member AND week_start = '2026-11-22') = 1795,
        'late Saturday save credits previous week');
    PERFORM pg_temp.expect((SELECT seconds FROM department_weekly_rankings WHERE department_code = 'tech' AND week_start = '2026-11-22') = 1795,
        'late Saturday save credits department in previous week');
END;
$$;

DO $$
DECLARE
    v_member bigint := sync_member('test-week-member', 'test-week', 'pr');
    v_cap_member bigint := sync_member('test-cap-member', 'test-cap', 'media');
    v_session study_sessions;
    v_id bigint;
BEGIN
    v_id := pg_temp.pending_session(v_member, '2026-11-28 23:50+03', 1800);
    PERFORM pg_temp.expect(sync_member('test-week-member', 'test-week', 'cme') = v_member, 'GDG linking survives a transfer');
    v_session := save_study_session(v_member, v_id);
    PERFORM pg_temp.expect((SELECT seconds FROM member_weekly_rankings WHERE member_id = v_member AND week_start = '2026-11-22') = 600,
        'ten minutes before Riyadh Sunday');
    PERFORM pg_temp.expect((SELECT seconds FROM member_weekly_rankings WHERE member_id = v_member AND week_start = '2026-11-29') = 1200,
        'twenty minutes after Riyadh Sunday');
    PERFORM pg_temp.expect((SELECT seconds FROM member_all_time_rankings WHERE member_id = v_member) = 1800, 'all-time member total counts session once');
    PERFORM pg_temp.expect((SELECT seconds FROM department_all_time_rankings WHERE department_code = 'pr') = 1800, 'all-time department total uses original department');
    PERFORM pg_temp.expect((SELECT seconds FROM department_all_time_rankings WHERE department_code = 'cme') = 0, 'transfer does not move history');
    PERFORM pg_temp.expect((SELECT department_code FROM member_directory WHERE member_id = v_member) = 'cme', 'island membership uses current department');

    -- Only 0.4 s falls in the old week, but the total establishes one whole second in the new week.
    v_id := pg_temp.pending_session(v_member, '2026-11-28 23:59:59.6+03', 1);
    PERFORM save_study_session(v_member, v_id);
    PERFORM pg_temp.expect((SELECT seconds FROM department_weekly_rankings WHERE department_code = 'cme' AND week_start = '2026-11-29') = 1,
        'fractional boundary allocates the earned whole second to the new week and new department');
    PERFORM pg_temp.expect((SELECT seconds FROM member_weekly_rankings WHERE member_id = v_member AND week_start = '2026-11-29') = 1201,
        'weekly split preserves whole seconds');

    CREATE TEMP TABLE expected_members ON COMMIT DROP AS TABLE member_weekly_study;
    CREATE TEMP TABLE expected_departments ON COMMIT DROP AS TABLE department_weekly_study;
    DELETE FROM member_weekly_study;
    DELETE FROM department_weekly_study;
    CALL rebuild_weekly_study();
    PERFORM pg_temp.expect(NOT EXISTS (
        (TABLE member_weekly_study EXCEPT TABLE pg_temp.expected_members)
        UNION ALL (TABLE pg_temp.expected_members EXCEPT TABLE member_weekly_study)
    ), 'member rebuild matches incremental aggregates');
    PERFORM pg_temp.expect(NOT EXISTS (
        (TABLE department_weekly_study EXCEPT TABLE pg_temp.expected_departments)
        UNION ALL (TABLE pg_temp.expected_departments EXCEPT TABLE department_weekly_study)
    ), 'department rebuild matches incremental aggregates');

    PERFORM save_study_session(v_cap_member, pg_temp.pending_session(v_cap_member, '2026-10-01 09:00+03', 376200));
    v_session := save_study_session(v_cap_member, pg_temp.pending_session(v_cap_member, '2026-10-07 09:00+03', 300));
    PERFORM pg_temp.expect(v_session.coins_awarded = 3 AND (SELECT (level, xp, coin_balance) = (20, 6275, 3765)
        FROM member_progress WHERE member_id = v_cap_member), 'display caps at level 20 while rewards continue');
END;
$$;

DO $$
DECLARE
    v_buyer bigint := sync_member('test-timer-member', 'test-timer', 'tech');
    v_visitor bigint := sync_member('test-world-visitor', 'test-world-visitor', 'media');
    v_request uuid := 'a0000000-0000-4000-8000-000000000001';
    v_tree bigint;
    v_hoodie bigint;
    v_purchase purchases;
    v_copies bigint[];
    v_gear bigint;
BEGIN
    INSERT INTO catalog_items (sku, name, kind, asset_key, coin_price) VALUES ('test-tree', 'Test Tree', 'decoration', 'tests/tree', 6)
    RETURNING id INTO v_tree;
    INSERT INTO catalog_items (sku, name, kind, asset_key, coin_price, minimum_level)
    VALUES ('test-hoodie', 'Test Hoodie', 'clothing', 'tests/hoodie', 0, 2) RETURNING id INTO v_hoodie;

    BEGIN
        PERFORM buy_catalog_item(v_visitor, v_request, v_hoodie, 1);
        RAISE EXCEPTION 'Level restriction expected';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
    BEGIN
        PERFORM buy_catalog_item(v_buyer, v_request, v_tree, 7);
        RAISE EXCEPTION 'Insufficient funds expected';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;

    v_purchase := buy_catalog_item(v_buyer, v_request, v_tree, 4);
    PERFORM pg_temp.expect(v_purchase.total_price = 24, 'purchase charges four units');
    SELECT array_agg(owned_item_id ORDER BY owned_item_id) INTO v_copies FROM purchase_copies WHERE purchase_id = v_purchase.id;
    PERFORM pg_temp.expect(cardinality(v_copies) = 4, 'four distinct owned copies');
    UPDATE catalog_items SET coin_price = 9 WHERE id = v_tree;
    PERFORM pg_temp.expect((buy_catalog_item(v_buyer, v_request, v_tree, 4)).id = v_purchase.id, 'retry returns original purchase after price change');
    PERFORM pg_temp.expect((SELECT count(*) FROM purchase_copies WHERE purchase_id = v_purchase.id) = 4, 'retry does not grant more items');
    BEGIN
        PERFORM buy_catalog_item(v_buyer, v_request, v_tree, 3);
        RAISE EXCEPTION 'Idempotency key payload mismatch expected';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;

    PERFORM place_decoration(v_buyer, v_copies[1], 0, 1, 2, 0, 0, 0);
    PERFORM place_decoration(v_buyer, v_copies[2], 3, 4, 5, 0, 0, 0);
    PERFORM place_decoration(v_buyer, v_copies[2], 6, 7, 8, 0, 0, 0);
    PERFORM pg_temp.expect((SELECT count(*) FROM world_placed_assets WHERE world_member_id = v_buyer) = 2, 'two trees occupy two copies and moving one does not duplicate it');
    PERFORM pg_temp.expect((SELECT position_x FROM world_placed_assets WHERE owned_item_id = v_copies[2]) = 6, 'move updates position');
    BEGIN
        PERFORM place_decoration(v_visitor, v_copies[3], 0, 0, 0, 0, 0, 0);
        RAISE EXCEPTION 'Cross-world ownership violation expected';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    BEGIN
        PERFORM resell_owned_item(v_buyer, v_copies[2]);
        RAISE EXCEPTION 'Placed copies cannot be resold';
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
    PERFORM pg_temp.expect(remove_decoration(v_buyer, v_copies[1]), 'remove first tree');
    PERFORM pg_temp.expect(EXISTS (SELECT FROM member_inventory WHERE owned_item_id = v_copies[1]), 'remove returns the same copy to inventory');
    PERFORM place_decoration(v_buyer, v_copies[1], 9, 8, 7, 0, 0, 0);
    PERFORM remove_decoration(v_buyer, v_copies[1]);
    PERFORM pg_temp.expect(resell_owned_item(v_buyer, v_copies[1]) = 6, 'resale refunds original price');
    PERFORM pg_temp.expect(resell_owned_item(v_buyer, v_copies[1]) = 6, 'resale retry returns original refund');
    PERFORM pg_temp.expect(NOT EXISTS (SELECT FROM member_inventory WHERE owned_item_id = v_copies[1]), 'resale removes only sold copy');
    PERFORM pg_temp.expect((SELECT count(*) FROM member_inventory WHERE member_id = v_buyer AND catalog_item_id = v_tree) = 2, 'other unplaced copies stay in inventory');
    PERFORM pg_temp.expect(EXISTS (SELECT FROM world_placed_assets WHERE owned_item_id = v_copies[2]), 'other placed copy stays in world');
    PERFORM pg_temp.expect((SELECT coin_balance FROM member_progress WHERE member_id = v_buyer) = 18, 'wallet charged and refunded only once');
    PERFORM pg_temp.expect((SELECT sum(amount) FROM coin_movements WHERE member_id = v_buyer) = 18, 'wallet reconciles with ledger');

    v_purchase := buy_catalog_item(v_buyer, gen_random_uuid(), v_hoodie, 1);
    SELECT owned_item_id INTO STRICT v_gear FROM purchase_copies WHERE purchase_id = v_purchase.id;
    BEGIN
        PERFORM set_world_equipment(v_visitor, 'clothing', v_gear);
        RAISE EXCEPTION 'Cannot equip another member''s clothing';
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
    PERFORM set_world_equipment(v_buyer, 'clothing', v_gear);
    PERFORM pg_temp.expect(EXISTS (SELECT FROM world_equipped_assets WHERE world_member_id = v_buyer AND owned_item_id = v_gear), 'member equips owned clothing');
    PERFORM set_world_equipment(v_buyer, 'clothing', NULL);
    PERFORM pg_temp.expect(EXISTS (SELECT FROM member_inventory WHERE owned_item_id = v_gear), 'unequipping returns same copy to inventory');
END;
$$;

ROLLBACK;
\echo Database behavior tests passed.

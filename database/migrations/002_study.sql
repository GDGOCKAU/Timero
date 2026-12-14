BEGIN;
SET LOCAL search_path = timero, pg_catalog;

CREATE FUNCTION sync_member(p_gdg_member_id text, p_public_id text, p_department_code text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_department_id smallint;
    v_member_id bigint;
BEGIN
    SELECT id INTO STRICT v_department_id FROM departments WHERE code = p_department_code;
    INSERT INTO members (gdg_member_id, public_id, department_id)
    VALUES (p_gdg_member_id, p_public_id, v_department_id)
    ON CONFLICT (gdg_member_id) DO UPDATE
        SET public_id = EXCLUDED.public_id, department_id = EXCLUDED.department_id
    RETURNING id INTO v_member_id;

    INSERT INTO worlds (member_id) VALUES (v_member_id) ON CONFLICT DO NOTHING;
    RETURN v_member_id;
END;
$$;

CREATE FUNCTION lock_member(p_member_id bigint) RETURNS members LANGUAGE plpgsql
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member members;
BEGIN
    SELECT * INTO STRICT v_member FROM members WHERE id = p_member_id FOR UPDATE;
    RETURN v_member;
END;
$$;

CREATE FUNCTION study_week_start(p_at timestamptz) RETURNS date LANGUAGE sql IMMUTABLE STRICT
SET search_path = pg_catalog, timero, pg_temp AS $$
    SELECT local_date - extract(dow FROM local_date)::integer
    FROM (SELECT (p_at AT TIME ZONE 'Asia/Riyadh')::date AS local_date) AS local_time;
$$;

CREATE FUNCTION session_weekly_seconds(p_session_id bigint)
RETURNS TABLE (week_start date, seconds bigint) LANGUAGE sql STABLE
SET search_path = pg_catalog, timero, pg_temp AS $$
    WITH pieces AS (
        SELECT w.start_at::date AS week_start,
               extract(epoch FROM (
                   least(i.ended_at, (w.start_at + interval '7 days') AT TIME ZONE 'Asia/Riyadh')
                   - greatest(i.started_at, w.start_at AT TIME ZONE 'Asia/Riyadh')
               )) AS duration
        FROM study_intervals AS i
        CROSS JOIN LATERAL generate_series(
            study_week_start(i.started_at)::timestamp,
            study_week_start(i.ended_at)::timestamp,
            interval '7 days'
        ) AS w(start_at)
        WHERE i.session_id = p_session_id AND i.ended_at IS NOT NULL
    ), weekly AS (
        SELECT week_start, sum(duration) AS duration
        FROM pieces
        GROUP BY week_start
    ), rounded AS (
        -- Allocate whole seconds chronologically, carrying fractional seconds between weeks.
        SELECT week_start,
               floor(sum(duration) OVER (ORDER BY week_start))
               - floor(coalesce(sum(duration) OVER (
                   ORDER BY week_start ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
               ), 0)) AS seconds
        FROM weekly
    )
    SELECT week_start, seconds::bigint FROM rounded WHERE seconds > 0;
$$;

-- Call after locking the session's member. A due timer is closed at its deadline.
CREATE FUNCTION settle_study_session(p_session study_sessions, p_now timestamptz, p_end boolean)
RETURNS study_sessions LANGUAGE plpgsql
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_due boolean := p_session.status = 'running' AND p_now >= p_session.expected_end_at;
    v_completed_at timestamptz;
    v_seconds integer;
BEGIN
    IF p_session.status NOT IN ('running', 'paused') OR NOT (v_due OR p_end) THEN
        RETURN p_session;
    END IF;

    IF p_session.status = 'running' THEN
        UPDATE study_intervals
        SET ended_at = greatest(started_at, least(p_now, p_session.expected_end_at))
        WHERE session_id = p_session.id AND ended_at IS NULL
        RETURNING ended_at INTO STRICT v_completed_at;
    ELSE
        SELECT greatest(p_now, max(ended_at)) INTO v_completed_at
        FROM study_intervals WHERE session_id = p_session.id;
    END IF;

    SELECT floor(coalesce(sum(extract(epoch FROM ended_at - started_at)), 0))::integer INTO v_seconds
    FROM study_intervals WHERE session_id = p_session.id;

    UPDATE study_sessions
    SET status = 'pending', expected_end_at = NULL, completed_at = v_completed_at, elapsed_seconds = v_seconds
    WHERE id = p_session.id RETURNING * INTO p_session;

    IF v_due THEN
        INSERT INTO completion_notifications (session_id, subscription_id, member_id)
        SELECT p_session.id, id, member_id FROM push_subscriptions WHERE member_id = p_session.member_id
        ON CONFLICT (session_id, subscription_id) DO NOTHING;
    END IF;
    RETURN p_session;
END;
$$;

CREATE FUNCTION start_study_session(p_member_id bigint, p_planned_seconds integer)
RETURNS study_sessions LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp SET TimeZone = 'UTC' AS $$
DECLARE
    v_member members := lock_member(p_member_id);
    v_session study_sessions;
    v_now timestamptz := clock_timestamp();
BEGIN
    IF p_planned_seconds IS NULL OR p_planned_seconds <= 0 THEN
        RAISE EXCEPTION 'Planned duration must be positive' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_session FROM study_sessions WHERE member_id = p_member_id AND status <> 'saved';
    IF FOUND THEN
        RETURN settle_study_session(v_session, v_now, false);
    END IF;

    INSERT INTO study_sessions (member_id, department_id, planned_seconds, status, started_at, expected_end_at)
    VALUES (p_member_id, v_member.department_id, p_planned_seconds, 'running',
            v_now, v_now + make_interval(secs => p_planned_seconds))
    RETURNING * INTO v_session;
    INSERT INTO study_intervals (session_id, started_at) VALUES (v_session.id, v_now);
    RETURN v_session;
END;
$$;

CREATE FUNCTION current_study_session(p_member_id bigint) RETURNS study_sessions LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_sessions;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO v_session FROM study_sessions WHERE member_id = p_member_id AND status <> 'saved';
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;
    RETURN settle_study_session(v_session, clock_timestamp(), false);
END;
$$;

CREATE FUNCTION change_study_session(p_member_id bigint, p_session_id bigint, p_action study_action)
RETURNS study_sessions LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp SET TimeZone = 'UTC' AS $$
DECLARE
    v_session study_sessions;
    v_now timestamptz;
    v_remaining interval;
BEGIN
    IF p_action IS NULL THEN
        RAISE EXCEPTION 'A study action is required' USING ERRCODE = '22023';
    END IF;

    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_sessions WHERE id = p_session_id AND member_id = p_member_id;
    v_now := clock_timestamp();
    v_session := settle_study_session(v_session, v_now, p_action = 'end');

    IF p_action = 'pause' AND v_session.status = 'running' THEN
        UPDATE study_intervals SET ended_at = greatest(v_now, started_at)
        WHERE session_id = p_session_id AND ended_at IS NULL;
        UPDATE study_sessions SET status = 'paused', expected_end_at = NULL
        WHERE id = p_session_id RETURNING * INTO v_session;
    ELSIF p_action = 'resume' AND v_session.status = 'paused' THEN
        SELECT greatest(v_now, max(ended_at)), make_interval(secs => v_session.planned_seconds)
            - coalesce(sum(ended_at - started_at), interval '0 seconds')
        INTO v_now, v_remaining FROM study_intervals WHERE session_id = p_session_id;

        INSERT INTO study_intervals (session_id, started_at) VALUES (p_session_id, v_now);
        UPDATE study_sessions SET status = 'running', expected_end_at = v_now + v_remaining
        WHERE id = p_session_id RETURNING * INTO v_session;
    END IF;
    RETURN v_session;
END;
$$;

CREATE FUNCTION discard_study_session(p_member_id bigint, p_session_id bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_sessions;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO v_session FROM study_sessions WHERE id = p_session_id AND member_id = p_member_id;
    IF NOT FOUND OR v_session.status = 'saved' THEN
        RETURN false;
    END IF;
    v_session := settle_study_session(v_session, clock_timestamp(), false);
    IF v_session.status <> 'pending' THEN
        RAISE EXCEPTION 'End the session before discarding it' USING ERRCODE = '55000';
    END IF;
    DELETE FROM study_sessions WHERE id = p_session_id;
    RETURN true;
END;
$$;

CREATE FUNCTION save_study_session(p_member_id bigint, p_session_id bigint)
RETURNS study_sessions LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member members := lock_member(p_member_id);
    v_session study_sessions;
    v_total_seconds bigint;
    v_coins bigint;
BEGIN
    SELECT * INTO STRICT v_session FROM study_sessions WHERE id = p_session_id AND member_id = p_member_id;
    IF v_session.status = 'saved' THEN
        RETURN v_session;
    END IF;
    v_session := settle_study_session(v_session, clock_timestamp(), false);
    IF v_session.status <> 'pending' THEN
        RAISE EXCEPTION 'End the session before saving it' USING ERRCODE = '55000';
    END IF;

    v_total_seconds := v_member.saved_seconds + v_session.elapsed_seconds;
    v_coins := (v_total_seconds / 300 - v_member.saved_seconds / 300) * 3;
    UPDATE study_sessions
    SET status = 'saved', saved_at = greatest(clock_timestamp(), v_session.completed_at),
        xp_awarded = v_total_seconds / 60 - v_member.xp, coins_awarded = v_coins
    WHERE id = p_session_id RETURNING * INTO v_session;

    UPDATE members SET saved_seconds = v_total_seconds, coin_balance = coin_balance + v_coins
    WHERE id = p_member_id;
    IF v_coins > 0 THEN
        INSERT INTO coin_movements (member_id, reason, amount, session_id)
        VALUES (p_member_id, 'study_reward', v_coins, p_session_id);
    END IF;

    INSERT INTO member_weekly_study (week_start, member_id, seconds)
    SELECT week_start, p_member_id, seconds FROM session_weekly_seconds(p_session_id) ORDER BY week_start
    ON CONFLICT (week_start, member_id) DO UPDATE SET seconds = member_weekly_study.seconds + EXCLUDED.seconds;

    INSERT INTO department_weekly_study (week_start, department_id, seconds)
    SELECT week_start, v_session.department_id, seconds FROM session_weekly_seconds(p_session_id) ORDER BY week_start
    ON CONFLICT (week_start, department_id) DO UPDATE SET seconds = department_weekly_study.seconds + EXCLUDED.seconds;
    RETURN v_session;
END;
$$;

CREATE PROCEDURE rebuild_weekly_study() LANGUAGE plpgsql
SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    -- Wait for member writers and prevent new saves during the rebuild.
    LOCK TABLE members IN EXCLUSIVE MODE;
    DELETE FROM member_weekly_study;
    DELETE FROM department_weekly_study;

    INSERT INTO member_weekly_study (week_start, member_id, seconds)
    SELECT w.week_start, s.member_id, sum(w.seconds)
    FROM study_sessions AS s CROSS JOIN LATERAL session_weekly_seconds(s.id) AS w
    WHERE s.status = 'saved'
    GROUP BY w.week_start, s.member_id;

    INSERT INTO department_weekly_study (week_start, department_id, seconds)
    SELECT w.week_start, s.department_id, sum(w.seconds)
    FROM study_sessions AS s CROSS JOIN LATERAL session_weekly_seconds(s.id) AS w
    WHERE s.status = 'saved'
    GROUP BY w.week_start, s.department_id;
END;
$$;

CREATE VIEW member_directory AS
SELECT m.id AS member_id, m.public_id, d.code AS department_code, d.name AS department_name
FROM members AS m JOIN departments AS d ON d.id = m.department_id;

CREATE VIEW member_progress AS
SELECT m.id AS member_id, m.saved_seconds, m.xp, m.coin_balance,
       (SELECT max(level) FROM levels WHERE minimum_xp <= m.xp) AS level
FROM members AS m;

CREATE VIEW member_weekly_rankings AS
SELECT w.week_start, w.member_id, m.public_id, w.seconds,
       rank() OVER (PARTITION BY w.week_start ORDER BY w.seconds DESC) AS rank
FROM member_weekly_study AS w JOIN members AS m ON m.id = w.member_id;

CREATE VIEW department_weekly_rankings AS
SELECT w.week_start, d.code AS department_code, d.name AS department_name, w.seconds,
       rank() OVER (PARTITION BY w.week_start ORDER BY w.seconds DESC) AS rank
FROM department_weekly_study AS w JOIN departments AS d ON d.id = w.department_id;

CREATE VIEW member_all_time_rankings AS
SELECT id AS member_id, public_id, saved_seconds AS seconds, rank() OVER (ORDER BY saved_seconds DESC) AS rank
FROM members;

CREATE VIEW department_all_time_rankings AS
SELECT d.code AS department_code, d.name AS department_name, coalesce(sum(w.seconds), 0)::bigint AS seconds,
       rank() OVER (ORDER BY coalesce(sum(w.seconds), 0) DESC) AS rank
FROM departments AS d LEFT JOIN department_weekly_study AS w ON w.department_id = d.id
GROUP BY d.id;

CREATE VIEW running_study_deadlines AS
SELECT id AS session_id, member_id, expected_end_at FROM study_sessions WHERE status = 'running';

REVOKE EXECUTE ON ALL ROUTINES IN SCHEMA timero FROM PUBLIC;
COMMIT;

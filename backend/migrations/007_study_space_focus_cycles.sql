BEGIN;
SET LOCAL search_path = timero, pg_catalog;

ALTER TABLE study_space_sessions
    ADD COLUMN study_mode text NOT NULL DEFAULT 'timer',
    ADD COLUMN break_planned_ms bigint,
    ADD COLUMN break_deadline_at timestamptz,
    ADD COLUMN break_paused_ms bigint,
    ADD COLUMN break_completed_at timestamptz,
    ADD COLUMN continued_session_id bigint,
    ADD CONSTRAINT study_space_focus_mode CHECK (
        (study_mode = 'timer' AND break_planned_ms IS NULL)
        OR (study_mode = 'pomodoro' AND planned_ms IS NOT DISTINCT FROM 1500000::bigint
            AND break_planned_ms IS NOT DISTINCT FROM 300000::bigint)
        OR (study_mode = 'deep' AND planned_ms IS NOT DISTINCT FROM 3000000::bigint
            AND break_planned_ms IS NOT DISTINCT FROM 600000::bigint)),
    ADD CONSTRAINT study_space_break_state CHECK (
        num_nonnulls(break_deadline_at, break_paused_ms, break_completed_at) = 0
        OR (num_nonnulls(break_deadline_at, break_paused_ms, break_completed_at) = 1
            AND break_planned_ms IS NOT NULL AND finished_at IS NOT NULL AND frozen_ms = planned_ms
            AND (break_paused_ms IS NULL OR break_paused_ms BETWEEN 1 AND break_planned_ms))),
    ADD CONSTRAINT study_space_continued_session CHECK (
        continued_session_id IS NULL OR (ended_at IS NOT NULL AND break_completed_at IS NOT NULL));

CREATE FUNCTION start_study_space_timer(p_member_id bigint, p_seconds integer, p_mode text)
RETURNS study_space_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member members;
    v_session study_space_sessions;
    v_now timestamptz;
    v_break_ms bigint;
BEGIN
    IF p_seconds IS NULL OR p_seconds < 1 OR p_mode IS NULL OR p_mode NOT IN ('timer', 'pomodoro', 'deep')
       OR (p_mode = 'pomodoro' AND p_seconds <> 1500) OR (p_mode = 'deep' AND p_seconds <> 3000) THEN
        RAISE EXCEPTION 'Invalid study program or duration' USING ERRCODE = '22023';
    END IF;
    v_member := lock_member(p_member_id);
    v_now := clock_timestamp();
    SELECT * INTO v_session FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NULL;
    IF FOUND THEN RETURN expire_study_space_timer(v_session, v_now); END IF;
    v_break_ms := CASE p_mode WHEN 'pomodoro' THEN 300000 WHEN 'deep' THEN 600000 END;
    INSERT INTO study_space_sessions (member_id, department_id, started_at, planned_ms, deadline_at, study_mode, break_planned_ms)
    VALUES (p_member_id, v_member.department_id, v_now, p_seconds::bigint * 1000,
        v_now + make_interval(secs => p_seconds), p_mode, v_break_ms) RETURNING * INTO v_session;
    RETURN v_session;
END;
$$;

CREATE OR REPLACE FUNCTION start_study_space_timer(p_member_id bigint, p_seconds integer) RETURNS study_space_sessions
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
    SELECT * FROM start_study_space_timer(p_member_id, p_seconds, 'timer');
$$;

-- Both expiry helpers run under the member lock, shared by focus, break and save operations.
CREATE FUNCTION expire_study_space_break(p_session study_space_sessions, p_now timestamptz)
RETURNS study_space_sessions LANGUAGE plpgsql SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    IF p_session.break_deadline_at <= p_now THEN
        UPDATE study_space_sessions SET break_completed_at = break_deadline_at, break_deadline_at = NULL
        WHERE id = p_session.id RETURNING * INTO p_session;
    END IF;
    RETURN p_session;
END;
$$;

CREATE OR REPLACE FUNCTION settle_study_space_timer(p_member_id bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
    v_now timestamptz;
BEGIN
    IF EXISTS (SELECT FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NULL
               AND (deadline_at <= clock_timestamp() OR break_deadline_at <= clock_timestamp())) THEN
        PERFORM lock_member(p_member_id);
        SELECT * INTO v_session FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NULL;
        IF FOUND THEN
            v_now := clock_timestamp();
            v_session := expire_study_space_timer(v_session, v_now);
            PERFORM expire_study_space_break(v_session, v_now);
        END IF;
    END IF;
END;
$$;

CREATE FUNCTION change_study_space_break(p_member_id bigint, p_session_id bigint, p_action text)
RETURNS study_space_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
    v_now timestamptz;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_space_sessions WHERE id = p_session_id AND member_id = p_member_id;
    v_now := clock_timestamp();
    v_session := expire_study_space_timer(v_session, v_now);
    IF v_session.ended_at IS NOT NULL OR v_session.finished_at IS NULL OR v_session.break_planned_ms IS NULL
       OR v_session.frozen_ms <> v_session.planned_ms THEN
        RAISE EXCEPTION 'A break requires a complete, unresolved focus session' USING ERRCODE = '55000';
    END IF;
    v_session := expire_study_space_break(v_session, v_now);
    CASE p_action
      WHEN 'start' THEN
        IF num_nonnulls(v_session.break_deadline_at, v_session.break_paused_ms, v_session.break_completed_at) = 0 THEN
            UPDATE study_space_sessions SET break_deadline_at = v_now + break_planned_ms * interval '1 millisecond'
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'pause' THEN
        IF v_session.break_deadline_at IS NOT NULL THEN
            UPDATE study_space_sessions SET break_deadline_at = NULL,
                break_paused_ms = least(break_planned_ms, ceil(extract(epoch FROM break_deadline_at - v_now) * 1000)::bigint)
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'resume' THEN
        IF v_session.break_paused_ms IS NOT NULL THEN
            UPDATE study_space_sessions SET break_deadline_at = v_now + break_paused_ms * interval '1 millisecond',
                break_paused_ms = NULL WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      ELSE
        RAISE EXCEPTION 'Invalid study break action' USING ERRCODE = '22023';
    END CASE;
    RETURN v_session;
END;
$$;

CREATE FUNCTION continue_study_space_cycle(p_member_id bigint, p_session_id bigint)
RETURNS study_space_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
    v_next study_space_sessions;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_space_sessions WHERE id = p_session_id AND member_id = p_member_id;
    IF v_session.continued_session_id IS NOT NULL THEN
        SELECT * INTO v_next FROM study_space_sessions
        WHERE id = v_session.continued_session_id AND member_id = p_member_id AND ended_at IS NULL;
        IF FOUND THEN RETURN expire_study_space_timer(v_next, clock_timestamp()); END IF;
        RAISE EXCEPTION 'The next focus session was already resolved' USING ERRCODE = '55000';
    END IF;
    v_session := expire_study_space_break(v_session, clock_timestamp());
    IF v_session.ended_at IS NOT NULL OR v_session.break_completed_at IS NULL THEN
        RAISE EXCEPTION 'The break must finish before starting the next round' USING ERRCODE = '55000';
    END IF;
    UPDATE study_space_sessions SET ended_at = finished_at WHERE id = p_session_id;
    v_next := start_study_space_timer(p_member_id, (v_session.planned_ms / 1000)::integer, v_session.study_mode);
    -- Retain the replay reference even if the next round is discarded.
    UPDATE study_space_sessions SET continued_session_id = v_next.id WHERE id = p_session_id;
    RETURN v_next;
END;
$$;

REVOKE EXECUTE ON FUNCTION start_study_space_timer(bigint, integer, text),
    expire_study_space_break(study_space_sessions, timestamptz), change_study_space_break(bigint, bigint, text),
    continue_study_space_cycle(bigint, bigint) FROM PUBLIC;
COMMIT;

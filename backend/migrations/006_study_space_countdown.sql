BEGIN;
SET LOCAL search_path = timero, pg_catalog;

ALTER TABLE study_space_sessions
    ADD COLUMN planned_ms bigint,
    ADD COLUMN deadline_at timestamptz,
    ADD COLUMN paused_remaining_ms bigint,
    ADD COLUMN finished_at timestamptz,
    ADD COLUMN frozen_ms bigint;

-- Give a previously running stopwatch ten remaining minutes and keep time already studied.
WITH migration_time AS (SELECT clock_timestamp() AS at)
UPDATE study_space_sessions AS s
SET planned_ms = 600000 + greatest(0, floor(extract(epoch FROM migration_time.at - s.started_at) * 1000)::bigint),
    deadline_at = migration_time.at + interval '10 minutes'
FROM migration_time
WHERE s.ended_at IS NULL;

ALTER TABLE study_space_sessions
    DROP COLUMN elapsed_ms,
    DROP COLUMN points,
    ADD COLUMN elapsed_ms bigint GENERATED ALWAYS AS
        (coalesce(frozen_ms, floor(extract(epoch FROM ended_at - started_at) * 1000)::bigint)) STORED,
    ADD COLUMN points bigint GENERATED ALWAYS AS
        (coalesce(frozen_ms, floor(extract(epoch FROM ended_at - started_at) * 1000)::bigint) / 1500000) STORED,
    ADD CONSTRAINT study_space_timer_state CHECK (
        (planned_ms IS NULL AND num_nonnulls(deadline_at, paused_remaining_ms, finished_at, frozen_ms) = 0)
        OR (planned_ms IS NOT NULL AND planned_ms > 0
            AND num_nonnulls(deadline_at, paused_remaining_ms, finished_at) = 1
            AND (finished_at IS NOT NULL) = (frozen_ms IS NOT NULL)
            AND (paused_remaining_ms IS NULL OR paused_remaining_ms BETWEEN 1 AND planned_ms)
            AND (frozen_ms IS NULL OR frozen_ms BETWEEN 0 AND planned_ms)
            AND (ended_at IS NULL OR (finished_at IS NOT NULL AND ended_at = finished_at)))
    );

CREATE FUNCTION study_space_remaining(p_session study_space_sessions, p_now timestamptz) RETURNS bigint
LANGUAGE sql IMMUTABLE SET search_path = pg_catalog, timero, pg_temp AS $$
    SELECT coalesce(p_session.paused_remaining_ms,
        least(p_session.planned_ms, greatest(0,
            ceil(extract(epoch FROM p_session.deadline_at - p_now) * 1000)::bigint)));
$$;

-- Called under the member lock so expiry and manual actions share one state transition.
CREATE FUNCTION expire_study_space_timer(p_session study_space_sessions, p_now timestamptz)
RETURNS study_space_sessions LANGUAGE plpgsql SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    IF p_session.deadline_at <= p_now THEN
        UPDATE study_space_sessions
        SET finished_at = deadline_at, frozen_ms = planned_ms, deadline_at = NULL
        WHERE id = p_session.id RETURNING * INTO p_session;
    END IF;
    RETURN p_session;
END;
$$;

CREATE FUNCTION settle_study_space_timer(p_member_id bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
BEGIN
    IF EXISTS (SELECT FROM study_space_sessions
        WHERE member_id = p_member_id AND ended_at IS NULL AND deadline_at <= clock_timestamp()) THEN
        PERFORM lock_member(p_member_id);
        SELECT * INTO v_session FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NULL;
        IF FOUND THEN PERFORM expire_study_space_timer(v_session, clock_timestamp()); END IF;
    END IF;
END;
$$;

CREATE FUNCTION start_study_space_timer(p_member_id bigint, p_seconds integer) RETURNS study_space_sessions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member members;
    v_session study_space_sessions;
    v_now timestamptz;
    v_planned_ms bigint := p_seconds::bigint * 1000;
BEGIN
    IF p_seconds IS NULL OR p_seconds < 1 THEN
        RAISE EXCEPTION 'A positive study duration is required' USING ERRCODE = '22023';
    END IF;
    v_member := lock_member(p_member_id);
    v_now := clock_timestamp();
    SELECT * INTO v_session FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NULL;
    IF FOUND THEN RETURN expire_study_space_timer(v_session, v_now); END IF;
    INSERT INTO study_space_sessions (member_id, department_id, started_at, planned_ms, deadline_at)
    VALUES (p_member_id, v_member.department_id, v_now, v_planned_ms, v_now + make_interval(secs => p_seconds))
    RETURNING * INTO v_session;
    RETURN v_session;
END;
$$;

CREATE FUNCTION change_study_space_timer(p_member_id bigint, p_session_id bigint, p_action text)
RETURNS study_space_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
    v_now timestamptz;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_space_sessions
    WHERE id = p_session_id AND member_id = p_member_id AND planned_ms IS NOT NULL;
    IF v_session.ended_at IS NOT NULL THEN
        IF p_action = 'save' THEN RETURN v_session; END IF;
        RAISE EXCEPTION 'The session was already saved' USING ERRCODE = '55000';
    END IF;
    v_now := clock_timestamp();
    v_session := expire_study_space_timer(v_session, v_now);
    CASE p_action
      WHEN 'pause' THEN
        IF v_session.deadline_at IS NOT NULL THEN
            UPDATE study_space_sessions
            SET paused_remaining_ms = study_space_remaining(v_session, v_now), deadline_at = NULL
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'resume' THEN
        IF v_session.paused_remaining_ms IS NOT NULL THEN
            UPDATE study_space_sessions
            SET deadline_at = v_now + paused_remaining_ms * interval '1 millisecond', paused_remaining_ms = NULL
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'end' THEN
        IF v_session.finished_at IS NULL THEN
            UPDATE study_space_sessions
            SET finished_at = greatest(v_now, started_at), frozen_ms = planned_ms - study_space_remaining(v_session, v_now),
                deadline_at = NULL, paused_remaining_ms = NULL
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'save', 'discard' THEN
        IF v_session.finished_at IS NULL THEN
            RAISE EXCEPTION 'The session must end before it can be resolved' USING ERRCODE = '55000';
        END IF;
        IF p_action = 'save' THEN
            UPDATE study_space_sessions SET ended_at = finished_at
            WHERE id = p_session_id RETURNING * INTO v_session;
        ELSE
            DELETE FROM study_space_sessions WHERE id = p_session_id;
            RETURN NULL;
        END IF;
      ELSE
        RAISE EXCEPTION 'Invalid study timer action' USING ERRCODE = '22023';
    END CASE;
    RETURN v_session;
END;
$$;

REVOKE EXECUTE ON FUNCTION study_space_remaining(study_space_sessions, timestamptz),
    expire_study_space_timer(study_space_sessions, timestamptz), settle_study_space_timer(bigint),
    start_study_space_timer(bigint, integer), change_study_space_timer(bigint, bigint, text) FROM PUBLIC;
COMMIT;

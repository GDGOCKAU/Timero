BEGIN;
SET LOCAL search_path = timero, pg_catalog;

ALTER TABLE study_space_sessions
    ADD COLUMN checkpoint_elapsed_ms bigint,
    ADD COLUMN checkpoint_paused boolean NOT NULL DEFAULT false,
    ADD CONSTRAINT study_space_checkpoint CHECK (
        (checkpoint_elapsed_ms IS NULL OR (study_mode = 'timer' AND planned_ms IS NOT NULL
            AND planned_ms >= 7200000 AND checkpoint_elapsed_ms >= 3600000
            AND checkpoint_elapsed_ms % 3600000 = 0 AND checkpoint_elapsed_ms < planned_ms))
        AND (NOT checkpoint_paused OR (checkpoint_elapsed_ms IS NOT NULL AND ended_at IS NULL
            AND paused_remaining_ms IS NOT NULL AND paused_remaining_ms = planned_ms - checkpoint_elapsed_ms)));

ALTER TABLE study_space_sessions DROP CONSTRAINT study_space_break_state,
    ADD CONSTRAINT study_space_break_state CHECK (
        num_nonnulls(break_deadline_at, break_paused_ms, break_completed_at) = 0
        OR (num_nonnulls(break_deadline_at, break_paused_ms, break_completed_at) = 1
            AND (checkpoint_paused OR (break_planned_ms IS NOT NULL AND finished_at IS NOT NULL AND frozen_ms = planned_ms))
            AND (break_paused_ms IS NULL OR break_paused_ms BETWEEN 1 AND coalesce(break_planned_ms, 300000))));

CREATE FUNCTION set_study_space_first_checkpoint() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    IF NEW.study_mode = 'timer' AND NEW.planned_ms >= 7200000 THEN
        NEW.checkpoint_elapsed_ms := 3600000;
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER study_space_first_checkpoint BEFORE INSERT ON study_space_sessions
FOR EACH ROW EXECUTE FUNCTION set_study_space_first_checkpoint();

CREATE FUNCTION study_space_checkpoint_at(p_session study_space_sessions) RETURNS timestamptz
LANGUAGE sql STABLE SET search_path = pg_catalog, timero, pg_temp AS $$
    SELECT p_session.deadline_at - (p_session.planned_ms - p_session.checkpoint_elapsed_ms) * interval '1 millisecond';
$$;

CREATE OR REPLACE FUNCTION expire_study_space_timer(p_session study_space_sessions, p_now timestamptz)
RETURNS study_space_sessions LANGUAGE plpgsql SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    -- Even a late request stops at the first unacknowledged hour of active focus.
    IF study_space_checkpoint_at(p_session) <= p_now THEN
        UPDATE study_space_sessions SET deadline_at = NULL, checkpoint_paused = true,
            paused_remaining_ms = planned_ms - checkpoint_elapsed_ms
        WHERE id = p_session.id RETURNING * INTO p_session;
    ELSIF p_session.deadline_at <= p_now THEN
        UPDATE study_space_sessions SET finished_at = deadline_at, frozen_ms = planned_ms, deadline_at = NULL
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
    IF EXISTS (SELECT FROM study_space_sessions AS s WHERE s.member_id = p_member_id AND s.ended_at IS NULL
               AND (s.deadline_at <= clock_timestamp() OR s.break_deadline_at <= clock_timestamp()
                    OR study_space_checkpoint_at(s) <= clock_timestamp())) THEN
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

CREATE OR REPLACE FUNCTION change_study_space_timer(p_member_id bigint, p_session_id bigint, p_action text)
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
            UPDATE study_space_sessions SET paused_remaining_ms = study_space_remaining(v_session, v_now), deadline_at = NULL
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'resume' THEN
        IF v_session.checkpoint_paused THEN
            RAISE EXCEPTION 'Choose whether to continue at the hourly checkpoint' USING ERRCODE = '55000';
        END IF;
        IF v_session.paused_remaining_ms IS NOT NULL THEN
            UPDATE study_space_sessions
            SET deadline_at = v_now + paused_remaining_ms * interval '1 millisecond', paused_remaining_ms = NULL
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'end' THEN
        IF v_session.finished_at IS NULL THEN
            UPDATE study_space_sessions
            SET finished_at = greatest(v_now, started_at), frozen_ms = planned_ms - study_space_remaining(v_session, v_now),
                deadline_at = NULL, paused_remaining_ms = NULL, checkpoint_paused = false, checkpoint_elapsed_ms = NULL,
                break_deadline_at = NULL, break_paused_ms = NULL, break_completed_at = NULL
            WHERE id = p_session_id RETURNING * INTO v_session;
        END IF;
      WHEN 'save', 'discard' THEN
        IF v_session.finished_at IS NULL THEN
            RAISE EXCEPTION 'The session must end before it can be resolved' USING ERRCODE = '55000';
        END IF;
        IF p_action = 'save' THEN
            UPDATE study_space_sessions SET ended_at = finished_at WHERE id = p_session_id RETURNING * INTO v_session;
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

CREATE FUNCTION apply_study_space_break(p_session study_space_sessions, p_now timestamptz, p_action text, p_duration_ms bigint)
RETURNS study_space_sessions LANGUAGE plpgsql SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    p_session := expire_study_space_break(p_session, p_now);
    CASE p_action
      WHEN 'start' THEN
        IF num_nonnulls(p_session.break_deadline_at, p_session.break_paused_ms, p_session.break_completed_at) = 0 THEN
            UPDATE study_space_sessions SET break_deadline_at = p_now + p_duration_ms * interval '1 millisecond'
            WHERE id = p_session.id RETURNING * INTO p_session;
        END IF;
      WHEN 'pause' THEN
        IF p_session.break_deadline_at IS NOT NULL THEN
            UPDATE study_space_sessions SET break_deadline_at = NULL,
                break_paused_ms = least(p_duration_ms, ceil(extract(epoch FROM break_deadline_at - p_now) * 1000)::bigint)
            WHERE id = p_session.id RETURNING * INTO p_session;
        END IF;
      WHEN 'resume' THEN
        IF p_session.break_paused_ms IS NOT NULL THEN
            UPDATE study_space_sessions SET break_deadline_at = p_now + break_paused_ms * interval '1 millisecond',
                break_paused_ms = NULL WHERE id = p_session.id RETURNING * INTO p_session;
        END IF;
      ELSE
        RAISE EXCEPTION 'Invalid study break action' USING ERRCODE = '22023';
    END CASE;
    RETURN p_session;
END;
$$;

CREATE OR REPLACE FUNCTION change_study_space_break(p_member_id bigint, p_session_id bigint, p_action text)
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
    RETURN apply_study_space_break(v_session, v_now, p_action, v_session.break_planned_ms);
END;
$$;

CREATE FUNCTION change_study_space_checkpoint(p_member_id bigint, p_session_id bigint, p_elapsed_ms bigint, p_action text)
RETURNS study_space_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
    v_now timestamptz;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_space_sessions WHERE id = p_session_id AND member_id = p_member_id;
    v_now := clock_timestamp();
    v_session := expire_study_space_timer(v_session, v_now);
    IF NOT v_session.checkpoint_paused OR v_session.checkpoint_elapsed_ms IS DISTINCT FROM p_elapsed_ms THEN
        RAISE EXCEPTION 'The hourly checkpoint changed' USING ERRCODE = '55000';
    END IF;
    IF p_action <> 'continue' THEN
        RETURN apply_study_space_break(v_session, v_now, p_action, 300000);
    END IF;

    v_session := expire_study_space_break(v_session, v_now);
    IF v_session.break_deadline_at IS NOT NULL OR v_session.break_paused_ms IS NOT NULL THEN
        RAISE EXCEPTION 'The hourly break is still in progress' USING ERRCODE = '55000';
    END IF;
    UPDATE study_space_sessions
    SET deadline_at = v_now + paused_remaining_ms * interval '1 millisecond', paused_remaining_ms = NULL,
        checkpoint_paused = false, checkpoint_elapsed_ms = CASE WHEN checkpoint_elapsed_ms + 3600000 < planned_ms
            THEN checkpoint_elapsed_ms + 3600000 END,
        break_deadline_at = NULL, break_paused_ms = NULL, break_completed_at = NULL
    WHERE id = p_session_id RETURNING * INTO v_session;
    RETURN v_session;
END;
$$;

CREATE OR REPLACE FUNCTION continue_study_space_cycle(p_member_id bigint, p_session_id bigint)
RETURNS study_space_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
    v_next study_space_sessions;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_space_sessions WHERE id = p_session_id AND member_id = p_member_id;
    IF v_session.break_planned_ms IS NULL OR v_session.finished_at IS NULL THEN
        RAISE EXCEPTION 'A completed focus round is required' USING ERRCODE = '55000';
    END IF;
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
    UPDATE study_space_sessions SET continued_session_id = v_next.id WHERE id = p_session_id;
    RETURN v_next;
END;
$$;

REVOKE EXECUTE ON FUNCTION set_study_space_first_checkpoint(), study_space_checkpoint_at(study_space_sessions),
    apply_study_space_break(study_space_sessions, timestamptz, text, bigint),
    change_study_space_checkpoint(bigint, bigint, bigint, text) FROM PUBLIC;
COMMIT;

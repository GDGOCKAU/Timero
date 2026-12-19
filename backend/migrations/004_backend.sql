BEGIN;

CREATE TABLE timero.member_identities (
    member_id bigint PRIMARY KEY REFERENCES timero.members,
    clerk_user_id text NOT NULL UNIQUE CHECK (btrim(clerk_user_id) <> ''),
    display_name text NOT NULL CHECK (display_name = btrim(display_name) AND char_length(display_name) BETWEEN 1 AND 120)
);

CREATE VIEW timero.linked_members AS
SELECT i.clerk_user_id, m.gdg_member_id, m.id AS member_id, i.display_name
FROM timero.member_identities AS i JOIN timero.members AS m ON m.id = i.member_id;

CREATE VIEW timero.member_profiles AS
SELECT d.member_id, d.public_id, coalesce(i.display_name, d.public_id) AS display_name,
       d.department_code, d.department_name
FROM timero.member_directory AS d LEFT JOIN timero.member_identities AS i USING (member_id);

CREATE FUNCTION timero.link_clerk_member(
    p_clerk_user_id text, p_gdg_member_id text, p_public_id text, p_department_code text, p_display_name text
) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member_id bigint;
    v_linked_id bigint;
BEGIN
    SELECT m.id INTO v_member_id
    FROM members AS m JOIN departments AS d ON d.id = m.department_id
    JOIN member_identities AS i ON i.member_id = m.id
    WHERE i.clerk_user_id = p_clerk_user_id AND m.gdg_member_id = p_gdg_member_id
        AND m.public_id = p_public_id AND d.code = p_department_code
        AND i.display_name = p_display_name;
    IF FOUND THEN
        RETURN v_member_id;
    END IF;

    v_member_id := sync_member(p_gdg_member_id, p_public_id, p_department_code);
    INSERT INTO member_identities AS i (member_id, clerk_user_id, display_name)
    VALUES (v_member_id, p_clerk_user_id, p_display_name)
    ON CONFLICT (member_id) DO UPDATE SET display_name = EXCLUDED.display_name
        WHERE i.clerk_user_id = EXCLUDED.clerk_user_id
    RETURNING member_id INTO v_linked_id;

    IF v_linked_id IS NULL THEN
        RAISE EXCEPTION 'Membership already linked' USING ERRCODE = '23505';
    END IF;
    RETURN v_linked_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION timero.link_clerk_member(text, text, text, text, text) FROM PUBLIC;

CREATE VIEW timero.paused_study_remaining AS
SELECT s.id AS session_id,
       greatest(0, ceil((s.planned_seconds - coalesce(sum(extract(epoch FROM i.ended_at - i.started_at)), 0)) * 1000))::bigint
           AS remaining_ms
FROM timero.study_sessions AS s JOIN timero.study_intervals AS i ON i.session_id = s.id
WHERE s.status = 'paused'
GROUP BY s.id;

CREATE FUNCTION timero.notify_study_change() RETURNS trigger LANGUAGE plpgsql
SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    PERFORM pg_notify('timero_study_change', coalesce(NEW.member_id, OLD.member_id)::text);
    RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION timero.notify_study_change() FROM PUBLIC;

-- PostgreSQL delivers NOTIFY only when the state change commits.
CREATE TRIGGER study_change
AFTER INSERT OR UPDATE OF status, expected_end_at OR DELETE ON timero.study_sessions
FOR EACH ROW EXECUTE FUNCTION timero.notify_study_change();

CREATE VIEW timero.first_ranked_week AS
SELECT min(week_start) AS week_start FROM timero.member_weekly_study;

ALTER TABLE timero.completion_notifications
    ADD COLUMN attempts integer NOT NULL DEFAULT 0,
    ADD COLUMN retry_at timestamptz,
    ADD COLUMN failed_at timestamptz;

CREATE INDEX completion_notifications_due_idx
ON timero.completion_notifications (coalesce(retry_at, queued_at), session_id, subscription_id)
WHERE delivered_at IS NULL AND failed_at IS NULL;

CREATE OR REPLACE VIEW timero.pending_completion_notifications AS
SELECT n.session_id, n.subscription_id, n.member_id, n.queued_at, s.endpoint, s.p256dh, s.auth_secret,
       n.attempts, coalesce(n.retry_at, n.queued_at) AS next_attempt_at
FROM timero.completion_notifications AS n
JOIN timero.push_subscriptions AS s ON s.id = n.subscription_id
WHERE n.delivered_at IS NULL AND n.failed_at IS NULL;

CREATE FUNCTION timero.record_push_failure(p_session_id bigint, p_subscription_id bigint, p_permanent boolean)
RETURNS void LANGUAGE sql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
    UPDATE completion_notifications
    SET attempts = attempts + 1,
        retry_at = clock_timestamp() + make_interval(secs => least(3600, 15 * (1 << least(attempts, 8)))),
        failed_at = CASE WHEN p_permanent THEN clock_timestamp() END
    WHERE session_id = p_session_id AND subscription_id = p_subscription_id
        AND delivered_at IS NULL AND failed_at IS NULL;
$$;
REVOKE EXECUTE ON FUNCTION timero.record_push_failure(bigint, bigint, boolean) FROM PUBLIC;

COMMIT;

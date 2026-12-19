BEGIN;
SET LOCAL search_path = timero, pg_catalog;

CREATE TABLE study_space_sessions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id bigint NOT NULL REFERENCES members,
    department_id smallint NOT NULL REFERENCES departments,
    started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    ended_at timestamptz CHECK (ended_at >= started_at),
    elapsed_ms bigint GENERATED ALWAYS AS (floor(extract(epoch FROM ended_at - started_at) * 1000)::bigint) STORED,
    points bigint GENERATED ALWAYS AS (floor(extract(epoch FROM ended_at - started_at) / 1500)::bigint) STORED
);
CREATE UNIQUE INDEX study_space_active_session ON study_space_sessions (member_id) WHERE ended_at IS NULL;
CREATE INDEX study_space_completed_sessions ON study_space_sessions (ended_at, member_id) WHERE ended_at IS NOT NULL;

CREATE TABLE study_space_catalog (
    item_id text PRIMARY KEY,
    kind text NOT NULL CHECK (kind IN ('decoration', 'title')),
    hours_required integer NOT NULL CHECK (hours_required >= 0),
    price integer NOT NULL CHECK (price >= 0),
    UNIQUE (item_id, kind)
);

-- Item IDs, unlock hours and study-point prices come from the original React catalog.
INSERT INTO study_space_catalog (item_id, kind, hours_required, price) VALUES
    ('tree', 'decoration', 0, 1), ('large-tree', 'decoration', 2, 2),
    ('pine', 'decoration', 2, 2), ('cherry', 'decoration', 5, 3),
    ('bush', 'decoration', 1, 1), ('garden', 'decoration', 1, 1),
    ('park', 'decoration', 6, 4), ('botanical', 'decoration', 9, 5),
    ('bench', 'decoration', 0, 1), ('streetlight', 'decoration', 2, 2),
    ('statue', 'decoration', 9, 5), ('path', 'decoration', 0, 1),
    ('fountain', 'decoration', 4, 3), ('pond', 'decoration', 6, 4),
    ('playground', 'decoration', 5, 3), ('gazebo', 'decoration', 7, 4),
    ('picnic', 'decoration', 3, 2), ('house', 'decoration', 4, 3),
    ('library', 'decoration', 10, 5), ('cafe', 'decoration', 7, 4),
    ('lounge', 'decoration', 8, 4), ('shop', 'decoration', 10, 5),
    ('innovation', 'decoration', 12, 6), ('recreation', 'decoration', 14, 7),
    ('community', 'decoration', 12, 6), ('greenhouse', 'decoration', 15, 7),
    ('observatory', 'decoration', 20, 9), ('tower', 'decoration', 25, 10),
    ('landmark', 'decoration', 30, 12), ('focus-tower', 'decoration', 9, 5),
    ('coding-lab', 'decoration', 11, 6), ('workshop-center', 'decoration', 13, 7),
    ('achievement-hall', 'decoration', 18, 8), ('collaboration-hub', 'decoration', 16, 8),
    ('leaderboard-arena', 'decoration', 22, 10), ('design-studio', 'decoration', 11, 6),
    ('devu-boutique', 'decoration', 12, 7), ('wellness-center', 'decoration', 17, 8),
    ('title-focus', 'title', 2, 0), ('title-owl', 'title', 5, 0),
    ('title-builder', 'title', 15, 0), ('title-champ', 'title', 50, 0);

CREATE TABLE study_space_items (
    member_id bigint NOT NULL REFERENCES members,
    item_id text NOT NULL,
    kind text NOT NULL,
    price_paid integer NOT NULL CHECK (price_paid >= 0),
    plot_id text CHECK (kind = 'decoration' AND plot_id IN (
        'west', 'east', 'north-west', 'north-east', 'plaza-west', 'plaza-east', 'shop-west', 'shop-east'
    ) OR plot_id IS NULL),
    equipped boolean NOT NULL DEFAULT false CHECK (NOT equipped OR kind = 'title'),
    PRIMARY KEY (member_id, item_id),
    UNIQUE (member_id, plot_id),
    FOREIGN KEY (item_id, kind) REFERENCES study_space_catalog (item_id, kind)
);
CREATE UNIQUE INDEX study_space_equipped_title ON study_space_items (member_id) WHERE equipped;

CREATE FUNCTION start_study_space_session(p_member_id bigint) RETURNS study_space_sessions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member members;
    v_session study_space_sessions;
BEGIN
    v_member := lock_member(p_member_id);
    SELECT * INTO v_session FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NULL;
    IF FOUND THEN RETURN v_session; END IF;
    INSERT INTO study_space_sessions (member_id, department_id)
    VALUES (p_member_id, v_member.department_id) RETURNING * INTO v_session;
    RETURN v_session;
END;
$$;

CREATE FUNCTION stop_study_space_session(p_member_id bigint, p_session_id bigint) RETURNS study_space_sessions
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_session study_space_sessions;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_session FROM study_space_sessions WHERE id = p_session_id AND member_id = p_member_id;
    IF v_session.ended_at IS NULL THEN
        UPDATE study_space_sessions SET ended_at = greatest(clock_timestamp(), started_at)
        WHERE id = p_session_id RETURNING * INTO v_session;
    END IF;
    RETURN v_session;
END;
$$;

CREATE FUNCTION buy_study_space_item(p_member_id bigint, p_item_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_item study_space_catalog;
    v_studied_ms bigint;
    v_earned bigint;
    v_spent bigint;
BEGIN
    PERFORM lock_member(p_member_id);
    IF EXISTS (SELECT FROM study_space_items WHERE member_id = p_member_id AND item_id = p_item_id) THEN RETURN; END IF;
    SELECT * INTO STRICT v_item FROM study_space_catalog WHERE item_id = p_item_id;
    SELECT coalesce(sum(elapsed_ms), 0), coalesce(sum(points), 0) INTO v_studied_ms, v_earned
    FROM study_space_sessions WHERE member_id = p_member_id AND ended_at IS NOT NULL;
    SELECT coalesce(sum(price_paid), 0) INTO v_spent FROM study_space_items WHERE member_id = p_member_id;
    IF v_studied_ms < v_item.hours_required * 3600000::bigint OR v_earned - v_spent < v_item.price THEN
        RAISE EXCEPTION 'Study requirement or point balance not met' USING ERRCODE = '55000';
    END IF;
    INSERT INTO study_space_items (member_id, item_id, kind, price_paid)
    VALUES (p_member_id, p_item_id, v_item.kind, v_item.price);
END;
$$;

CREATE FUNCTION equip_study_space_title(p_member_id bigint, p_item_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    PERFORM lock_member(p_member_id);
    UPDATE study_space_items SET equipped = false WHERE member_id = p_member_id AND equipped;
    IF p_item_id IS NOT NULL THEN
        UPDATE study_space_items SET equipped = true
        WHERE member_id = p_member_id AND item_id = p_item_id AND kind = 'title';
        IF NOT FOUND THEN RAISE EXCEPTION 'Owned title not found' USING ERRCODE = 'P0002'; END IF;
    END IF;
END;
$$;

CREATE FUNCTION place_study_space_item(p_member_id bigint, p_item_id text, p_plot_id text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    PERFORM lock_member(p_member_id);
    IF p_plot_id IS NULL THEN RAISE EXCEPTION 'Plot is required' USING ERRCODE = '22023'; END IF;
    UPDATE study_space_items SET plot_id = p_plot_id
    WHERE member_id = p_member_id AND item_id = p_item_id AND kind = 'decoration';
    IF NOT FOUND THEN RAISE EXCEPTION 'Owned decoration not found' USING ERRCODE = 'P0002'; END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION start_study_space_session(bigint), stop_study_space_session(bigint, bigint),
    buy_study_space_item(bigint, text), equip_study_space_title(bigint, text), place_study_space_item(bigint, text, text)
FROM PUBLIC;

COMMIT;

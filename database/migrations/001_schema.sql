BEGIN;

CREATE SCHEMA timero;
REVOKE ALL ON SCHEMA timero FROM PUBLIC;

SET LOCAL search_path = timero, pg_catalog;

CREATE TYPE study_status AS ENUM ('running', 'paused', 'pending', 'saved');
CREATE TYPE study_action AS ENUM ('pause', 'resume', 'end');
CREATE TYPE item_kind AS ENUM ('skin', 'clothing', 'appearance', 'decoration');
CREATE TYPE coin_reason AS ENUM ('study_reward', 'purchase', 'resale');

CREATE TABLE departments (
    id smallint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code text NOT NULL UNIQUE CHECK (code ~ '^[a-z]+$'),
    name text NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE levels (
    level smallint PRIMARY KEY CHECK (level BETWEEN 1 AND 20),
    minimum_xp bigint NOT NULL UNIQUE CHECK (
        (level = 1 AND minimum_xp = 0) OR (level > 1 AND minimum_xp > 0)
    )
);

CREATE TABLE members (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    gdg_member_id text NOT NULL UNIQUE CHECK (btrim(gdg_member_id) <> ''),
    public_id text NOT NULL CHECK (public_id = btrim(public_id) AND public_id <> ''),
    department_id smallint NOT NULL REFERENCES departments,
    saved_seconds bigint NOT NULL DEFAULT 0 CHECK (saved_seconds >= 0),
    xp bigint GENERATED ALWAYS AS (saved_seconds / 60) STORED,
    coin_balance bigint NOT NULL DEFAULT 0 CHECK (coin_balance >= 0)
);

CREATE UNIQUE INDEX members_public_id_idx ON members (lower(public_id) text_pattern_ops);
CREATE INDEX members_department_idx ON members (department_id, id);
CREATE INDEX members_all_time_idx ON members (saved_seconds DESC, id);

CREATE TABLE study_sessions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id bigint NOT NULL REFERENCES members,
    department_id smallint NOT NULL REFERENCES departments,
    planned_seconds integer NOT NULL CHECK (planned_seconds > 0),
    status study_status NOT NULL,
    started_at timestamptz NOT NULL CHECK (isfinite(started_at)),
    expected_end_at timestamptz,
    completed_at timestamptz,
    elapsed_seconds integer,
    saved_at timestamptz,
    xp_awarded bigint,
    coins_awarded bigint,
    UNIQUE (id, member_id),
    CHECK ((expected_end_at IS NOT NULL) = (status = 'running')),
    CHECK (expected_end_at IS NULL OR (isfinite(expected_end_at) AND expected_end_at >= started_at)),
    CHECK ((completed_at IS NOT NULL) = (status IN ('pending', 'saved'))),
    CHECK ((elapsed_seconds IS NOT NULL) = (status IN ('pending', 'saved'))),
    CHECK (completed_at IS NULL OR (isfinite(completed_at) AND completed_at >= started_at)),
    CHECK (elapsed_seconds BETWEEN 0 AND planned_seconds),
    CHECK ((saved_at IS NOT NULL) = (status = 'saved')),
    CHECK ((xp_awarded IS NOT NULL) = (status = 'saved')),
    CHECK ((coins_awarded IS NOT NULL) = (status = 'saved')),
    CHECK (saved_at IS NULL OR (isfinite(saved_at) AND saved_at >= completed_at)),
    CHECK (xp_awarded >= 0 AND coins_awarded >= 0)
);

CREATE UNIQUE INDEX study_sessions_current_idx ON study_sessions (member_id) WHERE status <> 'saved';
CREATE INDEX study_sessions_elapsed_idx ON study_sessions (expected_end_at, id) WHERE status = 'running';
CREATE INDEX study_sessions_member_history_idx ON study_sessions (member_id, started_at DESC) WHERE status = 'saved';

CREATE TABLE study_intervals (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id bigint NOT NULL REFERENCES study_sessions ON DELETE CASCADE,
    started_at timestamptz NOT NULL CHECK (isfinite(started_at)),
    ended_at timestamptz CHECK (isfinite(ended_at) AND ended_at >= started_at)
);

CREATE UNIQUE INDEX study_intervals_open_idx ON study_intervals (session_id) WHERE ended_at IS NULL;
CREATE INDEX study_intervals_session_idx ON study_intervals (session_id, started_at, id);

CREATE TABLE member_weekly_study (
    week_start date NOT NULL CHECK (extract(dow FROM week_start) = 0),
    member_id bigint NOT NULL REFERENCES members,
    seconds bigint NOT NULL CHECK (seconds > 0),
    PRIMARY KEY (week_start, member_id)
);

CREATE TABLE department_weekly_study (
    week_start date NOT NULL CHECK (extract(dow FROM week_start) = 0),
    department_id smallint NOT NULL REFERENCES departments,
    seconds bigint NOT NULL CHECK (seconds > 0),
    PRIMARY KEY (week_start, department_id)
);

CREATE INDEX member_weekly_ranking_idx ON member_weekly_study (week_start, seconds DESC, member_id);
CREATE INDEX department_weekly_ranking_idx ON department_weekly_study (week_start, seconds DESC, department_id);

CREATE TABLE worlds (
    member_id bigint PRIMARY KEY REFERENCES members
);

CREATE TABLE catalog_items (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku text NOT NULL UNIQUE CHECK (btrim(sku) <> ''),
    name text NOT NULL CHECK (btrim(name) <> ''),
    kind item_kind NOT NULL,
    asset_key text NOT NULL CHECK (btrim(asset_key) <> ''),
    coin_price integer NOT NULL CHECK (coin_price >= 0),
    minimum_level smallint REFERENCES levels,
    is_listed boolean NOT NULL DEFAULT true,
    UNIQUE (id, kind)
);

CREATE TABLE purchases (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id bigint NOT NULL REFERENCES members,
    request_id uuid NOT NULL,
    catalog_item_id bigint NOT NULL REFERENCES catalog_items,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price integer NOT NULL CHECK (unit_price >= 0),
    total_price bigint GENERATED ALWAYS AS (quantity::bigint * unit_price) STORED,
    purchased_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE (member_id, request_id),
    UNIQUE (id, member_id),
    UNIQUE (id, member_id, catalog_item_id, unit_price)
);

CREATE TABLE owned_items (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    purchase_id bigint NOT NULL,
    member_id bigint NOT NULL REFERENCES members,
    catalog_item_id bigint NOT NULL,
    kind item_kind NOT NULL,
    price_paid integer NOT NULL,
    sold_at timestamptz,
    is_owned boolean GENERATED ALWAYS AS (sold_at IS NULL) STORED,
    UNIQUE (id, member_id),
    UNIQUE (id, member_id, kind, is_owned),
    FOREIGN KEY (purchase_id, member_id, catalog_item_id, price_paid)
        REFERENCES purchases (id, member_id, catalog_item_id, unit_price),
    FOREIGN KEY (catalog_item_id, kind) REFERENCES catalog_items (id, kind)
);

CREATE INDEX owned_items_purchase_idx ON owned_items (purchase_id, id);
CREATE INDEX owned_items_member_idx ON owned_items (member_id, id) WHERE is_owned;

CREATE TABLE world_equipment (
    world_member_id bigint NOT NULL REFERENCES worlds (member_id),
    kind item_kind NOT NULL CHECK (kind <> 'decoration'),
    owned_item_id bigint NOT NULL,
    is_owned boolean GENERATED ALWAYS AS (true) STORED,
    PRIMARY KEY (world_member_id, kind),
    FOREIGN KEY (owned_item_id, world_member_id, kind, is_owned)
        REFERENCES owned_items (id, member_id, kind, is_owned)
);

CREATE TABLE world_placements (
    owned_item_id bigint PRIMARY KEY,
    world_member_id bigint NOT NULL REFERENCES worlds (member_id),
    kind item_kind GENERATED ALWAYS AS ('decoration'::item_kind) STORED,
    is_owned boolean GENERATED ALWAYS AS (true) STORED,
    position_x double precision NOT NULL CHECK (abs(position_x) < 'Infinity'::double precision),
    position_y double precision NOT NULL CHECK (abs(position_y) < 'Infinity'::double precision),
    position_z double precision NOT NULL CHECK (abs(position_z) < 'Infinity'::double precision),
    rotation_x double precision NOT NULL CHECK (abs(rotation_x) < 'Infinity'::double precision),
    rotation_y double precision NOT NULL CHECK (abs(rotation_y) < 'Infinity'::double precision),
    rotation_z double precision NOT NULL CHECK (abs(rotation_z) < 'Infinity'::double precision),
    FOREIGN KEY (owned_item_id, world_member_id, kind, is_owned)
        REFERENCES owned_items (id, member_id, kind, is_owned)
);

CREATE INDEX world_placements_world_idx ON world_placements (world_member_id, owned_item_id);

CREATE TABLE coin_movements (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id bigint NOT NULL REFERENCES members,
    reason coin_reason NOT NULL,
    amount bigint NOT NULL,
    session_id bigint UNIQUE,
    purchase_id bigint UNIQUE,
    owned_item_id bigint UNIQUE,
    recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    FOREIGN KEY (session_id, member_id) REFERENCES study_sessions (id, member_id),
    FOREIGN KEY (purchase_id, member_id) REFERENCES purchases (id, member_id),
    FOREIGN KEY (owned_item_id, member_id) REFERENCES owned_items (id, member_id),
    CHECK (
        (reason = 'study_reward' AND amount > 0 AND session_id IS NOT NULL AND purchase_id IS NULL AND owned_item_id IS NULL)
        OR (reason = 'purchase' AND amount <= 0 AND purchase_id IS NOT NULL AND session_id IS NULL AND owned_item_id IS NULL)
        OR (reason = 'resale' AND amount >= 0 AND owned_item_id IS NOT NULL AND session_id IS NULL AND purchase_id IS NULL)
    )
);

CREATE INDEX coin_movements_member_idx ON coin_movements (member_id, id);

CREATE TABLE push_subscriptions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id bigint NOT NULL REFERENCES members,
    device_id text NOT NULL CHECK (btrim(device_id) <> ''),
    endpoint text NOT NULL UNIQUE CHECK (btrim(endpoint) <> ''),
    p256dh text NOT NULL CHECK (btrim(p256dh) <> ''),
    auth_secret text NOT NULL CHECK (btrim(auth_secret) <> ''),
    UNIQUE (member_id, device_id),
    UNIQUE (id, member_id)
);

CREATE TABLE completion_notifications (
    session_id bigint NOT NULL,
    subscription_id bigint NOT NULL,
    member_id bigint NOT NULL,
    queued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    delivered_at timestamptz,
    PRIMARY KEY (session_id, subscription_id),
    FOREIGN KEY (session_id, member_id) REFERENCES study_sessions (id, member_id) ON DELETE CASCADE,
    FOREIGN KEY (subscription_id, member_id) REFERENCES push_subscriptions (id, member_id) ON DELETE CASCADE,
    CHECK (delivered_at >= queued_at)
);

CREATE INDEX completion_notifications_pending_idx ON completion_notifications (queued_at, session_id, subscription_id)
    WHERE delivered_at IS NULL;
CREATE INDEX completion_notifications_subscription_idx ON completion_notifications (subscription_id);

COMMIT;

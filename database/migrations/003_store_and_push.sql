BEGIN;
SET LOCAL search_path = timero, pg_catalog;

CREATE FUNCTION buy_catalog_item(p_member_id bigint, p_request_id uuid, p_catalog_item_id bigint, p_quantity integer)
RETURNS purchases LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_member members := lock_member(p_member_id);
    v_item catalog_items;
    v_purchase purchases;
    v_total_price bigint;
BEGIN
    IF p_request_id IS NULL OR p_catalog_item_id IS NULL OR p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'A request ID, catalog item and positive quantity are required' USING ERRCODE = '22023';
    END IF;

    SELECT * INTO v_purchase FROM purchases WHERE member_id = p_member_id AND request_id = p_request_id;
    IF FOUND THEN
        IF v_purchase.catalog_item_id <> p_catalog_item_id OR v_purchase.quantity <> p_quantity THEN
            RAISE EXCEPTION 'Purchase request ID already used with different details' USING ERRCODE = '22023';
        END IF;
        RETURN v_purchase;
    END IF;

    SELECT * INTO STRICT v_item FROM catalog_items WHERE id = p_catalog_item_id AND is_listed FOR SHARE;
    IF v_item.minimum_level IS NOT NULL AND NOT EXISTS (
        SELECT FROM levels WHERE level = v_item.minimum_level AND minimum_xp <= v_member.xp
    ) THEN
        RAISE EXCEPTION 'Member has not reached the listing minimum level' USING ERRCODE = '55000';
    END IF;

    v_total_price := p_quantity::bigint * v_item.coin_price;
    IF v_member.coin_balance < v_total_price THEN
        RAISE EXCEPTION 'Insufficient coins' USING ERRCODE = '55000';
    END IF;

    INSERT INTO purchases (member_id, request_id, catalog_item_id, quantity, unit_price)
    VALUES (p_member_id, p_request_id, p_catalog_item_id, p_quantity, v_item.coin_price)
    RETURNING * INTO v_purchase;

    INSERT INTO owned_items (purchase_id, member_id, catalog_item_id, kind, price_paid)
    SELECT v_purchase.id, p_member_id, v_item.id, v_item.kind, v_purchase.unit_price
    FROM generate_series(1, p_quantity);

    UPDATE members SET coin_balance = coin_balance - v_total_price WHERE id = p_member_id;
    INSERT INTO coin_movements (member_id, reason, amount, purchase_id)
    VALUES (p_member_id, 'purchase', -v_total_price, v_purchase.id);
    RETURN v_purchase;
END;
$$;

CREATE FUNCTION set_world_equipment(p_member_id bigint, p_kind item_kind, p_owned_item_id bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    IF p_kind IS NULL OR p_kind = 'decoration' THEN
        RAISE EXCEPTION 'An appearance slot is required' USING ERRCODE = '22023';
    END IF;
    PERFORM lock_member(p_member_id);

    IF p_owned_item_id IS NULL THEN
        DELETE FROM world_equipment WHERE world_member_id = p_member_id AND kind = p_kind;
    ELSE
        INSERT INTO world_equipment (world_member_id, kind, owned_item_id)
        VALUES (p_member_id, p_kind, p_owned_item_id)
        ON CONFLICT (world_member_id, kind) DO UPDATE SET owned_item_id = EXCLUDED.owned_item_id;
    END IF;
END;
$$;

CREATE FUNCTION place_decoration(
    p_member_id bigint, p_owned_item_id bigint,
    p_position_x double precision, p_position_y double precision, p_position_z double precision,
    p_rotation_x double precision, p_rotation_y double precision, p_rotation_z double precision
)
RETURNS world_placements LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_placement world_placements;
BEGIN
    PERFORM lock_member(p_member_id);
    INSERT INTO world_placements (world_member_id, owned_item_id, position_x, position_y, position_z,
                                  rotation_x, rotation_y, rotation_z)
    VALUES (p_member_id, p_owned_item_id, p_position_x, p_position_y, p_position_z,
            p_rotation_x, p_rotation_y, p_rotation_z)
    ON CONFLICT (owned_item_id) DO UPDATE
    SET position_x = EXCLUDED.position_x, position_y = EXCLUDED.position_y, position_z = EXCLUDED.position_z,
        rotation_x = EXCLUDED.rotation_x, rotation_y = EXCLUDED.rotation_y, rotation_z = EXCLUDED.rotation_z
    WHERE world_placements.world_member_id = p_member_id
    RETURNING * INTO STRICT v_placement;
    RETURN v_placement;
END;
$$;

CREATE FUNCTION remove_decoration(p_member_id bigint, p_owned_item_id bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    PERFORM lock_member(p_member_id);
    DELETE FROM world_placements WHERE world_member_id = p_member_id AND owned_item_id = p_owned_item_id;
    RETURN FOUND;
END;
$$;

CREATE FUNCTION resell_owned_item(p_member_id bigint, p_owned_item_id bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_item owned_items;
BEGIN
    PERFORM lock_member(p_member_id);
    SELECT * INTO STRICT v_item FROM owned_items WHERE id = p_owned_item_id AND member_id = p_member_id;
    IF NOT v_item.is_owned THEN
        RETURN v_item.price_paid;
    END IF;

    IF EXISTS (SELECT FROM world_placements WHERE owned_item_id = v_item.id)
        OR EXISTS (SELECT FROM world_equipment WHERE world_member_id = p_member_id AND owned_item_id = v_item.id)
    THEN
        RAISE EXCEPTION 'Remove the item from the world before reselling it' USING ERRCODE = '55000';
    END IF;

    UPDATE owned_items SET sold_at = clock_timestamp() WHERE id = v_item.id;
    UPDATE members SET coin_balance = coin_balance + v_item.price_paid WHERE id = p_member_id;
    INSERT INTO coin_movements (member_id, reason, amount, owned_item_id)
    VALUES (p_member_id, 'resale', v_item.price_paid, v_item.id);
    RETURN v_item.price_paid;
END;
$$;

CREATE VIEW listed_catalog AS
SELECT id AS catalog_item_id, sku, name, kind, asset_key, coin_price, minimum_level
FROM catalog_items WHERE is_listed;

CREATE VIEW member_inventory AS
SELECT o.id AS owned_item_id, o.member_id, o.catalog_item_id, c.sku, c.name, o.kind, o.price_paid, c.asset_key
FROM owned_items AS o JOIN catalog_items AS c ON c.id = o.catalog_item_id
WHERE o.is_owned
    AND NOT EXISTS (SELECT FROM world_placements AS p WHERE p.owned_item_id = o.id)
    AND NOT EXISTS (SELECT FROM world_equipment AS e WHERE e.world_member_id = o.member_id AND e.owned_item_id = o.id);

CREATE VIEW purchase_copies AS
SELECT purchase_id, member_id, id AS owned_item_id, catalog_item_id, price_paid, sold_at FROM owned_items;

CREATE VIEW world_equipped_assets AS
SELECT e.world_member_id, e.owned_item_id, e.kind, c.sku, c.asset_key
FROM world_equipment AS e
JOIN owned_items AS o ON o.id = e.owned_item_id
JOIN catalog_items AS c ON c.id = o.catalog_item_id;

CREATE VIEW world_placed_assets AS
SELECT p.world_member_id, p.owned_item_id, c.sku, c.asset_key,
       p.position_x, p.position_y, p.position_z, p.rotation_x, p.rotation_y, p.rotation_z
FROM world_placements AS p
JOIN owned_items AS o ON o.id = p.owned_item_id
JOIN catalog_items AS c ON c.id = o.catalog_item_id;

CREATE FUNCTION register_push_subscription(
    p_member_id bigint, p_device_id text, p_endpoint text, p_p256dh text, p_auth_secret text
)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
DECLARE
    v_subscription_id bigint;
BEGIN
    PERFORM lock_member(p_member_id);
    INSERT INTO push_subscriptions (member_id, device_id, endpoint, p256dh, auth_secret)
    VALUES (p_member_id, p_device_id, p_endpoint, p_p256dh, p_auth_secret)
    ON CONFLICT (member_id, device_id) DO UPDATE
    SET endpoint = EXCLUDED.endpoint, p256dh = EXCLUDED.p256dh, auth_secret = EXCLUDED.auth_secret
    RETURNING id INTO v_subscription_id;
    RETURN v_subscription_id;
END;
$$;

CREATE FUNCTION unregister_push_subscription(p_member_id bigint, p_subscription_id bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    PERFORM lock_member(p_member_id);
    DELETE FROM push_subscriptions WHERE member_id = p_member_id AND id = p_subscription_id;
    RETURN FOUND;
END;
$$;

CREATE VIEW pending_completion_notifications AS
SELECT n.session_id, n.subscription_id, n.member_id, n.queued_at, s.endpoint, s.p256dh, s.auth_secret
FROM completion_notifications AS n
JOIN push_subscriptions AS s ON s.id = n.subscription_id
WHERE n.delivered_at IS NULL;

CREATE FUNCTION mark_completion_delivered(p_session_id bigint, p_subscription_id bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, timero, pg_temp AS $$
BEGIN
    UPDATE completion_notifications SET delivered_at = greatest(clock_timestamp(), queued_at)
    WHERE session_id = p_session_id AND subscription_id = p_subscription_id AND delivered_at IS NULL;
    RETURN FOUND;
END;
$$;

REVOKE EXECUTE ON ALL ROUTINES IN SCHEMA timero FROM PUBLIC;
COMMIT;

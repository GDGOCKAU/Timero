BEGIN;

SELECT timero.sync_member('dev-tech-member', 'dev-tech', 'tech');
SELECT timero.sync_member('dev-pr-member', 'dev-pr', 'pr');
SELECT timero.sync_member('dev-cme-member', 'dev-cme', 'cme');
SELECT timero.sync_member('dev-media-member', 'dev-media', 'media');

INSERT INTO timero.catalog_items (sku, name, kind, asset_key, coin_price, minimum_level) VALUES
    ('devu-forest', 'Forest DEVU', 'skin', 'devu/skins/forest', 24, NULL),
    ('devu-hoodie', 'Campus Hoodie', 'clothing', 'devu/clothing/hoodie', 18, 2),
    ('devu-stargazer', 'Stargazer', 'appearance', 'devu/appearances/stargazer', 72, 3),
    ('world-tree', 'Date Palm', 'decoration', 'world/decor/date-palm', 6, NULL),
    ('world-light', 'Garden Light', 'decoration', 'world/decor/garden-light', 9, NULL)
ON CONFLICT (sku) DO NOTHING;

COMMIT;

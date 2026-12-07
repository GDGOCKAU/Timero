BEGIN;

INSERT INTO timero.departments (code, name) VALUES
    ('tech', 'Tech'), ('pr', 'PR'), ('cme', 'CME'), ('media', 'Media')
ON CONFLICT (code) DO NOTHING;

-- The nth upgrade costs 60 + 30 * (n - 1), with n = level - 1.
INSERT INTO timero.levels (level, minimum_xp)
SELECT level, 60 * (level - 1) + 15 * (level - 1) * (level - 2)
FROM generate_series(1, 20) AS levels(level)
ON CONFLICT (level) DO NOTHING;

COMMIT;

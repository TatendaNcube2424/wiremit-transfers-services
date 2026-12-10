-- All names and email addresses below are fictional demonstration data.
INSERT INTO customers (id, name, email) VALUES
    (1, 'Tariro Moyo', 'tariro.moyo@example.test'),
    (2, 'Amara Banda', 'amara.banda@example.test'),
    (3, 'Kuda Ndlovu', 'kuda.ndlovu@example.test');

INSERT INTO recipients (id, customer_id, name, email) VALUES
    (1, 1, 'Nyasha Moyo', 'nyasha.moyo@example.test'),
    (2, 1, 'Rudo Dube', 'rudo.dube@example.test'),
    (3, 2, 'Chipo Banda', 'chipo.banda@example.test'),
    (4, 2, 'Tawanda Phiri', 'tawanda.phiri@example.test'),
    (5, 3, 'Simba Ncube', 'simba.ncube@example.test');

-- Relative dates keep current-month, previous-month, and overdue examples useful.
-- Customer 3 intentionally has no transfers for Query C.
INSERT INTO transfers
    (id, customer_id, recipient_id, amount, fee, total, status, created_at)
VALUES
    (1, 1, 1, 100.00, 3.00, 103.00, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '2 hours'),
    (2, 1, 2, 50.00, 2.00, 52.00, 'PAID', date_trunc('month', CURRENT_TIMESTAMP) + (CURRENT_TIMESTAMP - date_trunc('month', CURRENT_TIMESTAMP)) * 0.20),
    (3, 1, 1, 66.67, 2.00, 68.67, 'FAILED', date_trunc('month', CURRENT_TIMESTAMP) + (CURRENT_TIMESTAMP - date_trunc('month', CURRENT_TIMESTAMP)) * 0.35),
    (4, 1, 2, 250.25, 7.51, 257.76, 'CANCELLED', date_trunc('month', CURRENT_TIMESTAMP) + (CURRENT_TIMESTAMP - date_trunc('month', CURRENT_TIMESTAMP)) * 0.50),
    (5, 2, 3, 1000.00, 30.00, 1030.00, 'PAID', date_trunc('month', CURRENT_TIMESTAMP) + (CURRENT_TIMESTAMP - date_trunc('month', CURRENT_TIMESTAMP)) * 0.65),
    (6, 2, 4, 80.75, 2.42, 83.17, 'PENDING', date_trunc('month', CURRENT_TIMESTAMP) + (CURRENT_TIMESTAMP - date_trunc('month', CURRENT_TIMESTAMP)) * 0.80),
    (7, 1, 1, 10.00, 2.00, 12.00, 'PAID', date_trunc('month', CURRENT_TIMESTAMP) - INTERVAL '3 days' + INTERVAL '10 hours'),
    (8, 2, 3, 725.40, 21.76, 747.16, 'FAILED', date_trunc('month', CURRENT_TIMESTAMP) - INTERVAL '8 days' + INTERVAL '13 hours'),
    (9, 2, 4, 12.34, 2.00, 14.34, 'CANCELLED', date_trunc('month', CURRENT_TIMESTAMP) - INTERVAL '12 days' + INTERVAL '8 hours'),
    (10, 1, 2, 999.99, 30.00, 1029.99, 'PENDING', date_trunc('month', CURRENT_TIMESTAMP) - INTERVAL '18 days' + INTERVAL '17 hours');

-- Explicit IDs make the demonstration predictable; advance identity sequences
-- so API-created rows receive new IDs without collisions.
ALTER TABLE customers ALTER COLUMN id RESTART WITH 4;
ALTER TABLE recipients ALTER COLUMN id RESTART WITH 6;
ALTER TABLE transfers ALTER COLUMN id RESTART WITH 11;

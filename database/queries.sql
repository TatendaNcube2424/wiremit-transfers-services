\echo 'Query A: Pending transfers older than one hour, with both party names.'
SELECT
    t.id AS transfer_id,
    c.name AS customer_name,
    r.name AS recipient_name,
    t.amount,
    t.fee,
    t.total,
    t.created_at
FROM transfers AS t
JOIN customers AS c ON c.id = t.customer_id
JOIN recipients AS r ON r.id = t.recipient_id
WHERE t.status = 'PENDING'
  AND t.created_at < CURRENT_TIMESTAMP - INTERVAL '1 hour'
ORDER BY t.created_at;

\echo 'Query B: Current-month totals per customer, including every transfer status.'
-- Customers with no current-month transfers are retained with zero totals.
SELECT
    c.id AS customer_id,
    c.name AS customer_name,
    COALESCE(SUM(t.amount), 0.00) AS total_transfer_amount,
    COALESCE(SUM(t.fee), 0.00) AS total_fees
FROM customers AS c
LEFT JOIN transfers AS t
    ON t.customer_id = c.id
   AND t.created_at >= date_trunc('month', CURRENT_TIMESTAMP)
   AND t.created_at < date_trunc('month', CURRENT_TIMESTAMP) + INTERVAL '1 month'
GROUP BY c.id, c.name
ORDER BY total_transfer_amount DESC, c.id;

\echo 'Query C: Customers for whom no transfer has ever been recorded.'
SELECT
    c.id AS customer_id,
    c.name AS customer_name,
    c.email
FROM customers AS c
WHERE NOT EXISTS (
    SELECT 1
    FROM transfers AS t
    WHERE t.customer_id = c.id
)
ORDER BY c.id;

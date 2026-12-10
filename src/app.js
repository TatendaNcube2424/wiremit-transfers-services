const express = require('express');
const { calculateTransferAmounts } = require('./services/feeCalculator');

const statuses = new Set(['PENDING', 'PAID', 'FAILED', 'CANCELLED']);
const transferFields = `id, customer_id AS "customerId", recipient_id AS "recipientId",
  amount, fee, total, status, created_at AS "createdAt"`;

function isId(value) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.param('id', (req, res, next, value) => {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !isId(id)) {
      return res.status(400).json({ error: 'ID must be a positive integer in the supported range' });
    }
    req.resourceId = id;
    next();
  });

  app.get('/health', async (req, res) => {
    try {
      await db.query('SELECT 1');
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ error: 'Database unavailable' });
    }
  });

  app.post('/transfers', async (req, res) => {
    const { customerId, recipientId, amount } = req.body ?? {};
    if (!isId(customerId) || !isId(recipientId)) {
      return res.status(400).json({ error: 'customerId and recipientId must be positive integers in the supported range' });
    }

    let amounts;
    try {
      amounts = calculateTransferAmounts(amount);
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
      return res.status(400).json({ error: error.message });
    }

    // A recipient can only exist for a valid customer because of its foreign key.
    const { rows } = await db.query(
      `INSERT INTO transfers (customer_id, recipient_id, amount, fee, total, status)
       SELECT customer_id, id, $3, $4, $5, 'PENDING'
       FROM recipients WHERE customer_id = $1 AND id = $2
       RETURNING ${transferFields}`,
      [customerId, recipientId, amounts.amount, amounts.fee, amounts.total],
    );
    if (!rows.length) {
      return res.status(400).json({ error: 'Customer does not exist or recipient does not belong to the customer' });
    }
    res.status(201).json(rows[0]);
  });

  app.get('/transfers/:id', async (req, res) => {
    const { rows } = await db.query(
      `SELECT ${transferFields} FROM transfers WHERE id = $1`,
      [req.resourceId],
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Transfer not found' });
    }
    res.json(rows[0]);
  });

  app.patch('/transfers/:id/cancel', async (req, res) => {
    const params = [req.resourceId];
    const { rows } = await db.query(
      `UPDATE transfers SET status = 'CANCELLED' WHERE id = $1 AND status = 'PENDING'
       RETURNING ${transferFields}`,
      params,
    );
    if (rows.length) {
      return res.json(rows[0]);
    }
    const existing = await db.query('SELECT 1 FROM transfers WHERE id = $1', params);
    if (!existing.rows.length) {
      return res.status(404).json({ error: 'Transfer not found' });
    }
    res.status(409).json({ error: 'Only PENDING transfers can be cancelled' });
  });

  app.get('/customers/:id/transfers', async (req, res) => {
    const { status } = req.query;
    if (status !== undefined && !statuses.has(status)) {
      return res.status(400).json({ error: 'status must be PENDING, PAID, FAILED, or CANCELLED' });
    }
    const params = [req.resourceId];
    if (status !== undefined) params.push(status);

    const { rows } = await db.query(
      `SELECT ${transferFields} FROM transfers WHERE customer_id = $1
       ${status === undefined ? '' : 'AND status = $2'}
       ORDER BY created_at DESC, id DESC`,
      params,
    );
    res.json(rows);
  });

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request body is too large' });
    }
    if (error.code === '23503' && req.method === 'POST' && req.path === '/transfers') {
      return res.status(400).json({ error: 'Customer or recipient is no longer available' });
    }
    console.error('API request failed:', error.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = createApp;

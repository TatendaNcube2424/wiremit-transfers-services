const request = require('supertest');
const createApp = require('./app');

const transfer = {
  id: 11, customerId: 1, recipientId: 2, amount: '100.50',
  fee: '3.02', total: '103.52', status: 'PENDING',
};

let db;
let api;

beforeEach(() => {
  db = { query: jest.fn() };
  api = request(createApp(db));
});

test('health checks the database and reports when it is unavailable', async () => {
  db.query.mockResolvedValueOnce({ rows: [] }).mockRejectedValueOnce(new Error('offline'));
  await api.get('/health').expect(200, { status: 'ok' });
  await api.get('/health').expect(503, { error: 'Database unavailable' });
  expect(db.query).toHaveBeenCalledWith('SELECT 1');
});

test('creates a pending transfer with the calculated fee and total', async () => {
  db.query.mockResolvedValue({ rows: [transfer] });
  await api.post('/transfers').send({ customerId: 1, recipientId: 2, amount: '100.50' })
    .expect(201, transfer);
  expect(db.query).toHaveBeenCalledWith(expect.stringContaining('customer_id = $1 AND id = $2'),
    [1, 2, 100.5, 3.02, 103.52]);
});

test('rejects an invalid amount before querying the database', async () => {
  await api.post('/transfers').send({ customerId: 1, recipientId: 2, amount: 5 }).expect(400);
  expect(db.query).not.toHaveBeenCalled();
});

test('rejects a recipient that does not belong to the customer', async () => {
  db.query.mockResolvedValue({ rows: [] });
  await api.post('/transfers').send({ customerId: 1, recipientId: 3, amount: 100 }).expect(400);
});

test('fetches a transfer and returns 404 for a missing one', async () => {
  db.query.mockResolvedValueOnce({ rows: [transfer] }).mockResolvedValueOnce({ rows: [] });
  await api.get('/transfers/11').expect(200, transfer);
  await api.get('/transfers/12').expect(404);
});

test('cancels a pending transfer and returns 409 on repeat', async () => {
  const cancelled = { ...transfer, status: 'CANCELLED' };
  db.query.mockResolvedValueOnce({ rows: [cancelled] })
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{}] });
  await api.patch('/transfers/11/cancel').expect(200, cancelled);
  await api.patch('/transfers/11/cancel').expect(409);
  expect(db.query).toHaveBeenCalledWith(expect.stringContaining("AND status = 'PENDING'"), [11]);
});

test('lists transfers with and without a status filter', async () => {
  db.query.mockResolvedValue({ rows: [transfer] });
  await api.get('/customers/1/transfers').expect(200, [transfer]);
  await api.get('/customers/1/transfers?status=PENDING').expect(200, [transfer]);
  expect(db.query).toHaveBeenNthCalledWith(1, expect.stringContaining('ORDER BY created_at DESC'), [1]);
  expect(db.query).toHaveBeenNthCalledWith(2, expect.stringContaining('AND status = $2'), [1, 'PENDING']);
});

test('rejects invalid IDs, statuses, and malformed JSON', async () => {
  await api.get('/transfers/abc').expect(400);
  await api.get('/customers/1/transfers?status=unknown').expect(400);
  await api.post('/transfers').type('json').send('{').expect(400);
  expect(db.query).not.toHaveBeenCalled();
});

const request = require('supertest');
const app = require('../src/app');
const db = require('./db');

jest.setTimeout(30000);

beforeAll(async () => {
    await db.connect();
});

beforeEach(async () => {
    await db.clear();
});

afterAll(async () => {
    await db.close();
});

const signup = async (email) => {
  const res = await request(app).post('/api/auth/register').send({ name: 'T', email, password: '123456' });
  return res.body.token;
};
const sub = (over = {}) => ({
  name: 'Netflix', cost: 500, cycle: 'monthly', startDate: '2026-01-01', category: 'Entertainment', usage: 1, ...over,
});

test('rejects requests without a token', async () => {
  expect((await request(app).get('/api/subscriptions')).status).toBe(401);
});

test('creates a subscription with computed fields', async () => {
  const t = await signup('a@a.com');
  const res = await request(app).post('/api/subscriptions').set('Authorization', `Bearer ${t}`).send(sub());
  expect(res.status).toBe(201);
  expect(res.body.monthlyCost).toBe(500);
  expect(res.body.nextRenewal).toBeTruthy();
});

test('validates input', async () => {
  const t = await signup('a@a.com');
  const res = await request(app).post('/api/subscriptions').set('Authorization', `Bearer ${t}`)
    .send(sub({ cost: -5, cycle: 'daily' }));
  expect(res.status).toBe(400);
});

test("a user cannot touch another user's subscription", async () => {
  const a = await signup('a@a.com');
  const b = await signup('b@b.com');
  const created = await request(app).post('/api/subscriptions').set('Authorization', `Bearer ${a}`).send(sub());
  const id = created.body._id;
  expect((await request(app).delete(`/api/subscriptions/${id}`).set('Authorization', `Bearer ${b}`)).status).toBe(404);
  expect((await request(app).put(`/api/subscriptions/${id}`).set('Authorization', `Bearer ${b}`).send(sub())).status).toBe(404);
});

test('insights totals, review list, and pause behaviour', async () => {
  const t = await signup('a@a.com');
  const auth = { Authorization: `Bearer ${t}` };
  const netflix = await request(app).post('/api/subscriptions').set(auth).send(sub());
  await request(app).post('/api/subscriptions').set(auth)
    .send(sub({ name: 'Cloud', cost: 1200, cycle: 'yearly', category: 'Cloud', usage: 5 }));

  let ins = (await request(app).get('/api/subscriptions/insights').set(auth)).body;
  expect(ins.monthlyTotal).toBe(600);          // 500 + 1200/12
  expect(ins.yearlyTotal).toBe(7200);
  expect(ins.review.items).toHaveLength(1);    // only Netflix (usage 1)
  expect(ins.review.potentialMonthlySavings).toBe(500);

  await request(app).patch(`/api/subscriptions/${netflix.body._id}/status`).set(auth).send({ status: 'paused' });
  ins = (await request(app).get('/api/subscriptions/insights').set(auth)).body;
  expect(ins.monthlyTotal).toBe(100);
});
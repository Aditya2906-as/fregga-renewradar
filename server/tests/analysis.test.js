const request = require('supertest');
const app = require('../src/app');
const db = require('./db');

beforeAll(db.connect);
beforeEach(db.clear);
afterAll(db.close);
afterEach(() => { delete process.env.GROQ_API_KEY; jest.restoreAllMocks(); });

const setup = async () => {
  const reg = await request(app).post('/api/auth/register').send({ name: 'T', email: 't@t.com', password: '123456' });
  const auth = { Authorization: `Bearer ${reg.body.token}` };
  await request(app).post('/api/subscriptions').set(auth).send({
    name: 'Netflix', cost: 500, cycle: 'monthly', startDate: '2026-01-01', category: 'Entertainment', usage: 1,
  });
  return auth;
};

const mockAI = (text) =>
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({ choices: [{ message: { content: text } }] }),
  });

test('requires authentication', async () => {
  expect((await request(app).post('/api/analysis')).status).toBe(401);
});

test('without an API key it uses the rule-based analyser', async () => {
  const auth = await setup();
  const res = await request(app).post('/api/analysis').set(auth);
  expect(res.status).toBe(200);
  expect(res.body.source).toBe('rules');
  expect(res.body.recommendations[0].name).toBe('Netflix');
});

test('AI output is sanitised: invented subscriptions dropped, savings come from our data', async () => {
  const auth = await setup();
  process.env.GROQ_API_KEY = 'test-key';
  mockAI(JSON.stringify({
    summary: 'You can save money.',
    recommendations: [
      { name: 'Netflix', action: 'cancel', reason: 'Rarely used.', monthlySaving: 99999 },
      { name: 'Ghost Service', action: 'cancel', reason: 'Invented.' },
    ],
    tips: ['Tip one'],
  }));
  const res = await request(app).post('/api/analysis').set(auth);
  expect(res.body.source).toBe('ai');
  expect(res.body.recommendations).toHaveLength(1);
  expect(res.body.recommendations[0].monthlySaving).toBe(500); // not 99999
});

test('falls back to rules when the AI returns garbage', async () => {
  const auth = await setup();
  process.env.GROQ_API_KEY = 'test-key';
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockAI('this is not json');
  const res = await request(app).post('/api/analysis').set(auth);
  expect(res.status).toBe(200);
  expect(res.body.source).toBe('rules');
  expect(res.body.notice).toBeDefined();
});

test('falls back to rules when the AI returns empty content', async () => {
  const auth = await setup();
  process.env.GROQ_API_KEY = 'test-key';
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockAI('');
  const res = await request(app).post('/api/analysis').set(auth);
  expect(res.body.source).toBe('rules');
});
const { buildFacts } = require('../src/services/analysisFacts');
const { ruleReport } = require('../src/services/ruleAnalyser');

const mk = (o) => ({
  name: 'X', category: 'Entertainment', cycle: 'monthly', cost: 100,
  usage: 3, startDate: new Date(2026, 0, 1), status: 'active', ...o,
});

test('totals, low-usage spend and health score', () => {
  const f = buildFacts([
    mk({ name: 'A', cost: 300, usage: 1 }),
    mk({ name: 'B', category: 'Cloud', cost: 1200, cycle: 'yearly', usage: 5 }),
  ]);
  expect(f.monthlyTotal).toBe(400);      // 300 + 1200/12
  expect(f.lowUsageSpend).toBe(300);
  expect(f.healthScore).toBe(48);        // 100 - 70 * 0.75 = 47.5 -> 48
});

test('ignores paused and cancelled subscriptions', () => {
  const f = buildFacts([mk({ name: 'A' }), mk({ name: 'B', status: 'paused' }), mk({ name: 'C', status: 'cancelled' })]);
  expect(f.activeCount).toBe(1);
});

test('detects overlapping categories but not "Other"', () => {
  const f = buildFacts([
    mk({ name: 'N1' }), mk({ name: 'N2' }),
    mk({ name: 'O1', category: 'Other' }), mk({ name: 'O2', category: 'Other' }),
  ]);
  expect(f.duplicates).toHaveLength(1);
  expect(f.duplicates[0].category).toBe('Entertainment');
});

test('rule report recommends cancelling usage-1 subscriptions', () => {
  const r = ruleReport(buildFacts([mk({ name: 'A', cost: 300, usage: 1 })]));
  expect(r.recommendations[0]).toMatchObject({ name: 'A', action: 'cancel', monthlySaving: 300 });
});

test('empty account gets a friendly message, not a crash', () => {
  const r = ruleReport(buildFacts([]));
  expect(r.recommendations).toEqual([]);
});
const { nextRenewal, monthlyCost } = require('../src/utils/billing');
const d = (y, m, day) => new Date(y, m - 1, day);

test('monthly renewal clamps to month end without drifting', () => {
  expect(nextRenewal(d(2024, 1, 31), 'monthly', d(2024, 2, 15))).toEqual(d(2024, 2, 29));
  expect(nextRenewal(d(2024, 1, 31), 'monthly', d(2024, 3, 1))).toEqual(d(2024, 3, 31));
});

test('future start date is its own next renewal', () => {
  expect(nextRenewal(d(2030, 1, 1), 'yearly', d(2026, 12, 17))).toEqual(d(2030, 1, 1));
});

test('renewal falling today counts as upcoming', () => {
  expect(nextRenewal(d(2026, 11, 17), 'monthly', d(2026, 12, 17))).toEqual(d(2026, 12, 17));
});

test('monthly equivalent cost for each cycle', () => {
  expect(monthlyCost(1200, 'yearly')).toBe(100);
  expect(monthlyCost(300, 'quarterly')).toBe(100);
  expect(monthlyCost(100, 'weekly')).toBe(433.33);
  expect(monthlyCost(649, 'monthly')).toBe(649);
});
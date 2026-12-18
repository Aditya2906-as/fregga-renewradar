const { differenceInCalendarDays } = require('date-fns');
const { nextRenewal, monthlyCost, round2 } = require('../utils/billing');

const sum = (arr, fn) => round2(arr.reduce((t, x) => t + fn(x), 0));

function buildFacts(subs, now = new Date()) {
  const active = subs
    .filter((s) => s.status === 'active')
    .map((s) => ({
      name: s.name,
      category: s.category,
      cycle: s.cycle,
      cost: s.cost,
      usage: s.usage,
      monthlyCost: monthlyCost(s.cost, s.cycle),
      daysToRenewal: differenceInCalendarDays(nextRenewal(s.startDate, s.cycle, now), now),
    }));

  const monthlyTotal = sum(active, (s) => s.monthlyCost);
  const lowUsage = active.filter((s) => s.usage <= 2).sort((a, b) => b.monthlyCost - a.monthlyCost);
  const lowUsageSpend = sum(lowUsage, (s) => s.monthlyCost);

  const groups = {};
  active.forEach((s) => {
    groups[s.category] ||= { category: s.category, count: 0, monthly: 0, names: [] };
    groups[s.category].count += 1;
    groups[s.category].monthly += s.monthlyCost;
    groups[s.category].names.push(s.name);
  });
  const categories = Object.values(groups)
    .map((g) => ({ ...g, monthly: round2(g.monthly) }))
    .sort((a, b) => b.monthly - a.monthly);

  const duplicates = categories.filter((c) => c.count >= 2 && c.category !== 'Other');
  const top = categories[0];

  // Health score: 100, minus a penalty for money spent on rarely-used services,
  // minus 10 per overlapping category (max 2). Clamped to 0-100.
  const lowShare = monthlyTotal ? lowUsageSpend / monthlyTotal : 0;
  const healthScore = Math.max(
    0,
    Math.min(100, Math.round(100 - 70 * lowShare - 10 * Math.min(duplicates.length, 2)))
  );

  return {
    activeCount: active.length,
    monthlyTotal,
    yearlyTotal: round2(monthlyTotal * 12),
    lowUsage,
    lowUsageSpend,
    categories,
    duplicates,
    topCategory: top && monthlyTotal ? { category: top.category, share: Math.round((top.monthly / monthlyTotal) * 100) } : null,
    healthScore,
    active,
  };
}

module.exports = { buildFacts };
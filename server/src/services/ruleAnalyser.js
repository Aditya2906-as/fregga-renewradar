const inr = (n) => `₹${n}`;
const when = (d) => (d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`);

function ruleReport(f) {
  if (f.activeCount === 0) {
    return { summary: 'Add a few subscriptions and I will analyse them for you.', recommendations: [], tips: [] };
  }

  const recommendations = f.lowUsage.map((s) => ({
    name: s.name,
    action: s.usage === 1 ? 'cancel' : 'review',
    reason:
      `Rated ${s.usage}/5 for usage but costs ${inr(s.monthlyCost)}/month.` +
      (s.daysToRenewal <= 7 ? ` It renews ${when(s.daysToRenewal)}, so decide before it charges you.` : ''),
    monthlySaving: s.monthlyCost,
  }));

  const tips = f.duplicates.map(
    (d) => `You pay for ${d.count} ${d.category} services (${d.names.join(', ')}). Keep the one you use most and rotate the rest.`
  );
  if (f.topCategory && f.activeCount >= 3 && f.topCategory.share >= 50) {
    tips.push(`${f.topCategory.category} takes ${f.topCategory.share}% of your subscription spend.`);
  }
  if (!tips.length) tips.push('Review your subscriptions every few months. Prices and habits both change.');

  const pct = f.monthlyTotal ? Math.round((f.lowUsageSpend / f.monthlyTotal) * 100) : 0;
  const summary =
    `You spend ${inr(f.monthlyTotal)}/month (${inr(f.yearlyTotal)}/year) on ${f.activeCount} active subscription${f.activeCount === 1 ? '' : 's'}. ` +
    (f.lowUsage.length
      ? `${inr(f.lowUsageSpend)}/month (${pct}%) goes to services you rarely use.`
      : 'Everything you pay for is getting decent use.');

  return { summary, recommendations, tips: tips.slice(0, 3) };
}

module.exports = { ruleReport };
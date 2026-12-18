import './InsightsPanel.css';

const formatCurrency = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN', {
  minimumFractionDigits: Number.isInteger(Number(amount)) ? 0 : 2,
  maximumFractionDigits: 2,
})}`;

const formatDate = (date) => {
  if (!date) return '—';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime())
    ? '—'
    : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const getCountdown = (daysLeft) => {
  if (daysLeft <= 0) return 'today';
  if (daysLeft === 1) return 'tomorrow';
  return `in ${daysLeft} days`;
};

export default function InsightsPanel({ insights, loading }) {
  if (loading) {
    return <p className="insights-state" role="status">Loading insights…</p>;
  }

  const data = insights || {};
  const categories = data.byCategory || [];
  const upcoming = data.upcoming || [];
  const review = data.review || {};
  const reviewItems = review.items || [];
  const largestCategory = Math.max(0, ...categories.map(({ monthly }) => Number(monthly) || 0));

  return (
    <section className="insights-panel" aria-label="Subscription insights">
      <div className="insights-stats">
        <article className="insight-stat">
          <h2>Monthly total</h2>
          <p>{formatCurrency(data.monthlyTotal)}</p>
        </article>
        <article className="insight-stat">
          <h2>Yearly total</h2>
          <p>{formatCurrency(data.yearlyTotal)}</p>
        </article>
        <article className="insight-stat">
          <h2>Active subscriptions</h2>
          <p>{data.activeCount ?? 0}</p>
        </article>
      </div>

      <div className="insights-details">
        <section className="insight-card" aria-labelledby="category-breakdown-title">
          <h2 id="category-breakdown-title">Category breakdown</h2>
          {categories.length ? (
            <ul className="category-breakdown">
              {categories.map(({ category, monthly }) => {
                const amount = Number(monthly) || 0;
                const width = largestCategory > 0 ? (amount / largestCategory) * 100 : 0;
                return (
                  <li className="category-row" key={category}>
                    <div className="category-label">
                      <span>{category}</span>
                      <span>{formatCurrency(amount)}</span>
                    </div>
                    <div className="category-track" aria-hidden="true">
                      <span className="category-bar" style={{ width: `${width}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="insight-empty">No category spending yet</p>}
        </section>

        <section className="insight-card" aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">Upcoming in 30 days</h2>
          {upcoming.length ? (
            <ul className="insight-list">
              {upcoming.map((item) => (
                <li key={item._id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>{formatDate(item.nextRenewal)} · {getCountdown(Number(item.daysLeft) || 0)}</span>
                  </div>
                  <span>{formatCurrency(item.cost)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="insight-empty">No upcoming renewals</p>}
        </section>

        <section className="insight-card review-card" aria-labelledby="review-title">
          <h2 id="review-title">Worth reviewing</h2>
          {reviewItems.length ? (
            <ul className="insight-list">
              {reviewItems.map((item) => (
                <li key={item._id}>
                  <div>
                    <strong>{item.name}</strong>
                    <span>Usage: {item.usage}/5</span>
                  </div>
                  <span>{formatCurrency(item.monthlyCost)}/month</span>
                </li>
              ))}
            </ul>
          ) : <p className="insight-empty">No low-usage subscriptions</p>}
          <p className="review-savings">
            You could save {formatCurrency(review.potentialMonthlySavings)}/month
          </p>
        </section>
      </div>
    </section>
  );
}

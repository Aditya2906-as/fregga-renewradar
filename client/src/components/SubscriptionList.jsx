import './SubscriptionList.css';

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

const titleCase = (value) => value ? `${value[0].toUpperCase()}${value.slice(1)}` : 'Other';

export default function SubscriptionList({ subs, loading, onEdit, onDelete, onStatus }) {
  if (loading) {
    return <p className="subscription-list-state" role="status">Loading subscriptions…</p>;
  }

  if (!subs.length) {
    return <p className="subscription-list-state">No subscriptions yet</p>;
  }

  return (
    <div className="subscription-list-wrap">
      <table className="subscription-list">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Category</th>
            <th scope="col">Cost</th>
            <th scope="col">Monthly equivalent</th>
            <th scope="col">Next renewal</th>
            <th scope="col">Usage</th>
            <th scope="col">Status</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {subs.map((sub) => {
            const usage = Math.min(5, Math.max(0, Number(sub.usage) || 0));
            const statusActions = sub.status === 'active'
              ? [{ label: 'Pause', status: 'paused' }, { label: 'Cancel', status: 'cancelled' }]
              : sub.status === 'paused'
                ? [{ label: 'Resume', status: 'active' }, { label: 'Cancel', status: 'cancelled' }]
                : [];

            return (
              <tr key={sub._id}>
                <th scope="row">{sub.name}</th>
                <td>{sub.category || 'Other'}</td>
                <td>{formatCurrency(sub.cost)} / {sub.cycle}</td>
                <td>{formatCurrency(sub.monthlyCost)}</td>
                <td>{formatDate(sub.nextRenewal)}</td>
                <td>
                  <span className="usage-dots" role="img" aria-label={`Usage ${usage} out of 5`}>
                    {Array.from({ length: 5 }, (_, index) => (
                      <span key={index} className={index < usage ? 'usage-dot is-filled' : 'usage-dot'} aria-hidden="true" />
                    ))}
                  </span>
                </td>
                <td><span className={`subscription-status status-${sub.status}`}>{titleCase(sub.status)}</span></td>
                <td>
                  <div className="subscription-actions">
                    <button type="button" onClick={() => onEdit(sub)}>Edit</button>
                    <button type="button" onClick={() => onDelete(sub._id)}>Delete</button>
                    {statusActions.map(({ label, status }) => (
                      <button type="button" key={status} onClick={() => onStatus(sub._id, status)}>{label}</button>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

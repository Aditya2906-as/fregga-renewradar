import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import InsightsPanel from '../components/InsightsPanel';
import SubscriptionForm from '../components/SubscriptionForm';
import SubscriptionList from '../components/SubscriptionList';

const CATEGORIES = ['Entertainment', 'Music', 'Productivity', 'Education', 'Cloud', 'Fitness', 'Other'];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [subs, setSubs] = useState([]);
  const [insights, setInsights] = useState(null);
  const [filters, setFilters] = useState({ status: 'active', category: '', q: '', sort: 'renewal' });
  const [editing, setEditing] = useState(null); // null = add mode, object = edit mode
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const [s, i] = await Promise.all([
        api.get('/subscriptions', { params }),
        api.get('/subscriptions/insights'),
      ]);
      setSubs(s.data);
      setInsights(i.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load data. Is the server running?');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  // Throws on failure so the form can show the message
  const save = async (data) => {
    if (editing?._id) await api.put(`/subscriptions/${editing._id}`, data);
    else await api.post('/subscriptions', data);
    setEditing(null);
    await load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this subscription permanently?')) return;
    await api.delete(`/subscriptions/${id}`);
    load();
  };

  const changeStatus = async (id, status) => {
    await api.patch(`/subscriptions/${id}/status`, { status });
    load();
  };

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  return (
    <div className="container">
      <header>
        <h1>RenewRadar</h1>
        <span>Hi, {user.name} <button onClick={logout}>Logout</button></span>
      </header>

      {error && <p className="error">{error}</p>}
      <InsightsPanel insights={insights} loading={loading} />

      <SubscriptionForm key={editing?._id || 'new'} initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />

      <div className="filters">
        <input placeholder="Search..." value={filters.q} onChange={setFilter('q')} />
        <select value={filters.status} onChange={setFilter('status')}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filters.category} onChange={setFilter('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={filters.sort} onChange={setFilter('sort')}>
          <option value="renewal">Next renewal</option>
          <option value="cost">Highest cost</option>
          <option value="name">Name</option>
          <option value="newest">Newest</option>
        </select>
      </div>

      <SubscriptionList subs={subs} loading={loading} onEdit={setEditing} onDelete={remove} onStatus={changeStatus} />
    </div>
  );
}
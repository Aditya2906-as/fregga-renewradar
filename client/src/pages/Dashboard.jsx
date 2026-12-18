import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import InsightsPanel from '../components/InsightsPanel';
import SubscriptionForm from '../components/SubscriptionForm';
import SubscriptionList from '../components/SubscriptionList';
import AiAnalyser from '../components/AiAnalyser';
import GuidedTour from '../components/GuidedTour';

const CATEGORIES = ['Entertainment', 'Music', 'Productivity', 'Education', 'Cloud', 'Fitness', 'Other'];
const TOUR_KEY = 'rr_tour_seen';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [subs, setSubs] = useState([]);
  const [insights, setInsights] = useState(null);
  const [filters, setFilters] = useState({ status: 'active', category: '', q: '', sort: 'renewal' });
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0); // bumps when data is mutated (tells the analyser it is stale)
  const [tourOpen, setTourOpen] = useState(() => {
    try { return !localStorage.getItem(TOUR_KEY); } catch { return false; }
  });

  const closeTour = () => {
    try { localStorage.setItem(TOUR_KEY, '1'); } catch { /* storage unavailable */ }
    setTourOpen(false);
  };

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
    setVersion((v) => v + 1);
    await load();
  };

  // For actions that have no form to show errors in
  const mutate = async (fn) => {
    setError('');
    try {
      await fn();
      setVersion((v) => v + 1);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || 'Action failed. Please try again.');
    }
  };

  const remove = (id) => {
    if (!window.confirm('Delete this subscription permanently?')) return;
    mutate(() => api.delete(`/subscriptions/${id}`));
  };

  const changeStatus = (id, status) => mutate(() => api.patch(`/subscriptions/${id}/status`, { status }));

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });

  return (
    <div className="container">
      <header>
        <h1>RenewRadar</h1>
        <span>
          <button className="btn-help" data-tour="help" onClick={() => setTourOpen(true)}>❓ How to use</button>
          Hi, {user.name} <button onClick={logout}>Logout</button>
        </span>
      </header>

      {error && <p className="error">{error}</p>}

      <div data-tour="insights"><InsightsPanel insights={insights} loading={loading} /></div>
      <div data-tour="analyser"><AiAnalyser version={version} /></div>

      <div data-tour="form">
        <SubscriptionForm key={editing?._id || 'new'} initial={editing} onSubmit={save} onCancel={() => setEditing(null)} />
      </div>

      <div className="filters" data-tour="filters">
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

      <div data-tour="list">
        <SubscriptionList subs={subs} loading={loading} onEdit={setEditing} onDelete={remove} onStatus={changeStatus} />
      </div>

      <GuidedTour open={tourOpen} onClose={closeTour} />
    </div>
  );
  
}

//changes maded

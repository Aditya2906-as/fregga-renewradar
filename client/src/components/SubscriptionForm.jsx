import { useState, useEffect } from 'react';

const CATEGORIES = [
  'Entertainment',
  'Music',
  'Productivity',
  'Education',
  'Cloud',
  'Fitness',
  'Other',
];

const CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly'];

const initialState = {
  name: '',
  cost: '',
  cycle: 'monthly',
  startDate: '',
  category: '',
  usage: 3,
  notes: '',
};

export default function SubscriptionForm({ initial, onSubmit, onCancel }) {
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(!!initial);

  useEffect(() => {
    if (initial) {
      setEditing(true);
      setForm({
        name: initial.name || '',
        cost: initial.cost !== undefined ? initial.cost : '',
        cycle: initial.cycle || 'monthly',
        startDate: initial.startDate
          ? new Date(initial.startDate).toISOString().split('T')[0]
          : '',
        category: initial.category || '',
        usage: initial.usage !== undefined ? initial.usage : 3,
        notes: initial.notes || '',
      });
    } else {
      setEditing(false);
      setForm(initialState);
      setErrors({});
      setServerError('');
    }
  }, [initial]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => { const next = { ...prev }; delete next[name]; return next; });
    }
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Name is required.';
    else if (form.name.length > 80) next.name = 'Name must be at most 80 characters.';

    const costNum = Number(form.cost);
    if (form.cost === '' || form.cost === null) next.cost = 'Cost is required.';
    else if (!Number.isFinite(costNum)) next.cost = 'Enter a valid number.';
    else if (costNum < 0) next.cost = 'Cost must be at least 0.';

    if (!CYCLES.includes(form.cycle)) next.cycle = 'Select a valid cycle.';

    if (!form.startDate) next.startDate = 'Start date is required.';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.startDate)) next.startDate = 'Start date must be YYYY-MM-DD.';

    if (form.category && !CATEGORIES.includes(form.category)) next.category = 'Select a valid category.';

    if (form.usage === '' || form.usage === null) next.usage = 'Usage is required.';
    else {
      const u = Number(form.usage);
      if (!Number.isInteger(u) || u < 1 || u > 5) next.usage = 'Usage must be 1–5.';
    }

    if (form.notes && form.notes.length > 300) next.notes = 'Notes must be at most 300 characters.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setBusy(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        cost: Number(form.cost),
        cycle: form.cycle,
        startDate: form.startDate,
        category: form.category || undefined,
        usage: Number(form.usage),
        notes: form.notes || undefined,
      });
      setForm(initialState);
      setErrors({});
      setServerError('');
      setEditing(false);
    } catch (err) {
      const data = err.response?.data;
      if (data && data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
        const first = data.errors[0];
        setServerError(typeof first === 'object' && first.msg ? `${first.path}: ${first.msg}` : String(first));
      } else if (data && data.message) {
        setServerError(data.message);
      } else {
        setServerError(err.message || 'Something went wrong.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="subscription-form" onSubmit={handleSubmit} noValidate>
      <label>
        Name
        <input
          name="name"
          type="text"
          placeholder="e.g. Netflix"
          value={form.name}
          onChange={(e) => setField('name', e.target.value)}
          required
        />
        {errors.name && <span className="error">{errors.name}</span>}
      </label>

      <label>
        Cost
        <input
          name="cost"
          type="number"
          min="0"
          step="0.01"
          placeholder="e.g. 9.99"
          value={form.cost}
          onChange={(e) => setField('cost', e.target.value)}
        />
        {errors.cost && <span className="error">{errors.cost}</span>}
      </label>

      <label>
        Cycle
        <select
          name="cycle"
          value={form.cycle}
          onChange={(e) => setField('cycle', e.target.value)}
        >
          {CYCLES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>

      <label>
        Start date
        <input
          name="startDate"
          type="date"
          value={form.startDate}
          onChange={(e) => setField('startDate', e.target.value)}
        />
        {errors.startDate && <span className="error">{errors.startDate}</span>}
      </label>

      <label>
        Category
        <select
          name="category"
          value={form.category}
          onChange={(e) => setField('category', e.target.value)}
        >
          <option value="">Select a category</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>

      <label>
        How often do you use it?
        <input
          name="usage"
          type="range"
          min="1"
          max="5"
          value={form.usage}
          onChange={(e) => setField('usage', Number(e.target.value))}
        />
        <span>{form.usage}</span>
        {errors.usage && <span className="error">{errors.usage}</span>}
      </label>

      <label>
        Notes
        <textarea
          name="notes"
          placeholder="Any extra details…"
          value={form.notes}
          onChange={(e) => setField('notes', e.target.value)}
        />
        {errors.notes && <span className="error">{errors.notes}</span>}
      </label>

      {serverError && <p className="error">{serverError}</p>}

      <button type="submit" disabled={busy}>
        {busy ? (editing ? 'Updating…' : 'Adding…') : editing ? 'Update' : 'Add'}
      </button>

      {editing && <button type="button" onClick={() => onCancel()} disabled={busy}>Cancel</button>}
    </form>
  );
}

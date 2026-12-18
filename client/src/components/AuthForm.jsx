import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthForm({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await (isLogin ? login({ email: form.email, password: form.password }) : register(form));
      navigate('/');
    } catch (err) {
      const first = err.response?.data?.errors?.[0];
      setError(first ? `${first.path}: ${first.msg}` : err.response?.data?.message || 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-card">
      <h1>RenewRadar</h1>
      <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>
      <form onSubmit={onSubmit}>
        {!isLogin && <input name="name" placeholder="Name" value={form.name} onChange={onChange} required />}
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={onChange} required />
        <input name="password" type="password" placeholder="Password (min 6)" value={form.password}
               onChange={onChange} minLength={6} required />
        {error && <p className="error">{error}</p>}
        {busy && <p className="muted small">The first request can take up to a minute while the free server wakes up.</p>}
        <button disabled={busy}>{busy ? 'Please wait...' : isLogin ? 'Login' : 'Register'}</button>
      </form>
      <p>
        {isLogin ? <>No account? <Link to="/register">Register</Link></> : <>Have an account? <Link to="/login">Login</Link></>}
      </p>
    </div>
  );
}
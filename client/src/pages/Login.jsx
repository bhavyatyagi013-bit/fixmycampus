import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Form } from 'react-bootstrap';
import AuthShell from './AuthShell';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';

const DEMO = [
  { role: 'Admin', icon: 'bi-shield-check', email: 'admin@campus.edu', password: 'admin123' },
  { role: 'Technician', icon: 'bi-wrench-adjustable', email: 'tech@campus.edu', password: 'tech123' },
  { role: 'Student', icon: 'bi-mortarboard', email: 'student@campus.edu', password: 'student123' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const doLogin = async (email, password) => {
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in" subtitle="Use your campus email.">
      {error && <Alert variant="danger" className="py-2">{error}</Alert>}
      <Form onSubmit={(e) => { e.preventDefault(); doLogin(form.email, form.password); }} className="d-grid gap-3">
        <Form.Group controlId="email">
          <Form.Label>Email</Form.Label>
          <Form.Control type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Form.Group>
        <Form.Group controlId="password">
          <Form.Label>Password</Form.Label>
          <Form.Control type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Form.Group>
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </Form>

      <div className="fm-demo">
        <span className="fm-demo-label">Try a demo account</span>
        <div className="fm-demo-grid">
          {DEMO.map((d) => (
            <button key={d.role} type="button" disabled={busy} onClick={() => doLogin(d.email, d.password)}>
              <i className={`bi ${d.icon}`} />
              {d.role}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-4 mb-0 text-body-secondary">New here? <Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
}

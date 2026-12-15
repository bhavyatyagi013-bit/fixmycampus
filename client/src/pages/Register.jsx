import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Alert, Button, ButtonGroup, Col, Form, Row, ToggleButton } from 'react-bootstrap';
import AuthShell from './AuthShell';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', department: '', rollNo: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    setError('');
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create an account" subtitle="For students and staff. Technician accounts are created by the admin.">
      {error && <Alert variant="danger" className="py-2">{error}</Alert>}
      <Form onSubmit={submit} className="d-grid gap-3">
        <ButtonGroup className="w-100">
          {[['student', 'Student'], ['staff', 'Staff']].map(([v, l]) => (
            <ToggleButton key={v} id={`role-${v}`} type="radio" name="role" value={v} variant="outline-primary" checked={form.role === v} onChange={set('role')}>{l}</ToggleButton>
          ))}
        </ButtonGroup>
        <Form.Group controlId="name"><Form.Label>Full name</Form.Label><Form.Control required value={form.name} onChange={set('name')} /></Form.Group>
        <Form.Group controlId="email"><Form.Label>Email</Form.Label><Form.Control type="email" required value={form.email} onChange={set('email')} /></Form.Group>
        <Row className="g-3">
          <Col><Form.Group controlId="dept"><Form.Label>Department</Form.Label><Form.Control value={form.department} onChange={set('department')} /></Form.Group></Col>
          {form.role === 'student' && <Col><Form.Group controlId="roll"><Form.Label>Roll no.</Form.Label><Form.Control value={form.rollNo} onChange={set('rollNo')} /></Form.Group></Col>}
        </Row>
        <Form.Group controlId="password">
          <Form.Label>Password</Form.Label>
          <Form.Control type="password" required autoComplete="new-password" value={form.password} onChange={set('password')} />
          <Form.Text>At least 6 characters.</Form.Text>
        </Form.Group>
        <Button type="submit" size="lg" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</Button>
      </Form>
      <p className="mt-4 mb-0 text-body-secondary">Already registered? <Link to="/login">Sign in</Link></p>
    </AuthShell>
  );
}

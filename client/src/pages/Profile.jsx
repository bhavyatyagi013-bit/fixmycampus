import { useState } from 'react';
import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import api, { errMsg } from '../api/client';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ROLES } from '../utils/constants';

export default function Profile() {
  const { user, setUser } = useAuth();
  const notify = useToast();
  const [form, setForm] = useState({ name: user.name, department: user.department || '', rollNo: user.rollNo || '', phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.put('/auth/me', form);
      setUser(res.data);
      notify('Profile saved');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      notify('Password updated');
    } catch (err) {
      notify(errMsg(err), 'danger');
    }
  };

  return (
    <div className="fm-page fm-narrow">
      <PageHeader title="Profile" />
      <div className="fm-profile-card mb-3">
        <Avatar name={user.name} size={64} />
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <span className="fm-role"><i className={`bi ${ROLES[user.role].icon}`} /> {ROLES[user.role].label}{user.specialization ? `, ${user.specialization}` : ''}</span>
        </div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <Panel title="Your details" className="mb-3">
        <Form onSubmit={save}>
          <Row className="g-3">
            <Col md={6}><Form.Label>Full name</Form.Label><Form.Control required value={form.name} onChange={set('name')} /></Col>
            <Col md={6}><Form.Label>Phone</Form.Label><Form.Control type="tel" value={form.phone} onChange={set('phone')} /></Col>
            <Col md={6}><Form.Label>Department</Form.Label><Form.Control value={form.department} onChange={set('department')} /></Col>
            {user.role === 'student' && <Col md={6}><Form.Label>Roll no.</Form.Label><Form.Control value={form.rollNo} onChange={set('rollNo')} /></Col>}
            <Col xs={12}><Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save details'}</Button></Col>
          </Row>
        </Form>
      </Panel>
      <Panel title="Password">
        <Form onSubmit={changePw}>
          <Row className="g-3">
            <Col md={6}><Form.Label>Current password</Form.Label><Form.Control type="password" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Col>
            <Col md={6}><Form.Label>New password</Form.Label><Form.Control type="password" required minLength={6} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Col>
            <Col xs={12}><Button type="submit" variant="outline-primary">Update password</Button></Col>
          </Row>
        </Form>
      </Panel>
    </div>
  );
}

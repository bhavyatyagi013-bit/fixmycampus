import { useState } from 'react';
import { Alert, Badge, Button, Col, Form, InputGroup, Modal, Row, Table } from 'react-bootstrap';
import api, { errMsg } from '../api/client';
import useApi from '../components/useApi';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, ROLES } from '../utils/constants';

const blank = { name: '', email: '', password: '', role: 'technician', specialization: 'Electrical', department: '', phone: '' };

export default function Users() {
  const { user: me } = useAuth();
  const notify = useToast();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const { data, setData, loading, error } = useApi('/users', { role, q });
  const [show, setShow] = useState(false);
  const [form, setForm] = useState(blank);
  const [formErr, setFormErr] = useState('');
  const [saving, setSaving] = useState(false);

  const update = async (u, changes, msg) => {
    try {
      const res = await api.put(`/users/${u._id}`, changes);
      setData((d) => d.map((x) => (x._id === u._id ? { ...x, ...res.data } : x)));
      notify(msg);
    } catch (err) {
      notify(errMsg(err), 'danger');
    }
  };

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErr('');
    try {
      const res = await api.post('/users', { ...form, specialization: form.role === 'technician' ? form.specialization : '' });
      setData((d) => [...d, { ...res.data, reported: 0 }]);
      notify(`${res.data.name} added as ${ROLES[res.data.role].label.toLowerCase()}`);
      setShow(false);
      setForm(blank);
    } catch (err) {
      setFormErr(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fm-page">
      <PageHeader title="Users" subtitle="Manage roles and create technician accounts.">
        <Button onClick={() => setShow(true)}><i className="bi bi-person-plus me-1" /> Add user</Button>
      </PageHeader>

      <div className="fm-toolbar">
        <InputGroup className="fm-search">
          <InputGroup.Text><i className="bi bi-search" /></InputGroup.Text>
          <Form.Control placeholder="Search name, email or department" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" />
        </InputGroup>
        <Form.Select value={role} onChange={(e) => setRole(e.target.value)} className="w-auto" aria-label="Role">
          <option value="">All roles</option>
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Form.Select>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? <Loader /> : (
        <Panel bodyClass="p-0">
          <div className="table-responsive">
            <Table hover className="fm-table mb-0">
              <thead>
                <tr><th>Name</th><th>Role</th><th className="d-none d-md-table-cell">Department / skill</th><th className="d-none d-sm-table-cell text-center">Reported</th><th className="text-end">Account</th></tr>
              </thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u._id} className={u.active ? '' : 'opacity-50'}>
                    <td>
                      <div className="fm-person">
                        <Avatar name={u.name} size={32} />
                        <span>{u.name} {u._id === me._id && <Badge bg="secondary" className="ms-1">You</Badge>}<small>{u.email}</small></span>
                      </div>
                    </td>
                    <td>
                      <Form.Select size="sm" value={u.role} disabled={u._id === me._id} onChange={(e) => update(u, { role: e.target.value }, `${u.name} is now ${ROLES[e.target.value].label.toLowerCase()}`)} aria-label={`Role for ${u.name}`} style={{ minWidth: 130 }}>
                        {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </Form.Select>
                    </td>
                    <td className="d-none d-md-table-cell text-body-secondary">{u.role === 'technician' ? u.specialization : u.department}{u.rollNo ? `, ${u.rollNo}` : ''}</td>
                    <td className="d-none d-sm-table-cell text-center">{u.reported}</td>
                    <td className="text-end">
                      <Form.Check type="switch" id={`active-${u._id}`} className="d-inline-block" checked={u.active} disabled={u._id === me._id}
                        label={<span className="small">{u.active ? 'Active' : 'Disabled'}</span>}
                        onChange={(e) => update(u, { active: e.target.checked }, e.target.checked ? `${u.name} reactivated` : `${u.name} deactivated`)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Panel>
      )}

      <Modal show={show} onHide={() => setShow(false)} centered>
        <Form onSubmit={create}>
          <Modal.Header closeButton><Modal.Title as="h5">Add user</Modal.Title></Modal.Header>
          <Modal.Body>
            {formErr && <Alert variant="danger" className="py-2">{formErr}</Alert>}
            <Row className="g-3">
              <Col xs={12}><Form.Label>Full name</Form.Label><Form.Control required value={form.name} onChange={set('name')} /></Col>
              <Col xs={12}><Form.Label>Email</Form.Label><Form.Control type="email" required value={form.email} onChange={set('email')} /></Col>
              <Col xs={6}><Form.Label>Temporary password</Form.Label><Form.Control required minLength={6} value={form.password} onChange={set('password')} /></Col>
              <Col xs={6}>
                <Form.Label>Role</Form.Label>
                <Form.Select value={form.role} onChange={set('role')}>
                  {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </Form.Select>
              </Col>
              {form.role === 'technician' ? (
                <Col xs={6}>
                  <Form.Label>Specialisation</Form.Label>
                  <Form.Select value={form.specialization} onChange={set('specialization')}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </Form.Select>
                </Col>
              ) : (
                <Col xs={6}><Form.Label>Department</Form.Label><Form.Control value={form.department} onChange={set('department')} /></Col>
              )}
              <Col xs={6}><Form.Label>Phone</Form.Label><Form.Control value={form.phone} onChange={set('phone')} /></Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="link" className="text-body-secondary" onClick={() => setShow(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add user'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

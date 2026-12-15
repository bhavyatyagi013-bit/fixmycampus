import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import api, { errMsg } from '../api/client';
import useApi from '../components/useApi';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import ConfirmModal from '../components/ConfirmModal';
import { useToast } from '../context/ToastContext';

const TYPES = ['Academic', 'Hostel', 'Library', 'Admin', 'Facility', 'Sports', 'Other'];
const ICONS = { Academic: 'bi-mortarboard', Hostel: 'bi-house-door', Library: 'bi-book', Admin: 'bi-briefcase', Facility: 'bi-cup-hot', Sports: 'bi-trophy', Other: 'bi-building' };
const blank = { name: '', code: '', type: 'Academic', floors: 1 };

export default function Buildings() {
  const notify = useToast();
  const { data, setData, loading, error, reload } = useApi('/buildings');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blank);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const open = (b) => {
    setForm(b ? { name: b.name, code: b.code, type: b.type, floors: b.floors } : blank);
    setEditing(b || 'new');
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing === 'new') await api.post('/buildings', form);
      else await api.put(`/buildings/${editing._id}`, form);
      notify(editing === 'new' ? `${form.name} added` : 'Building updated');
      setEditing(null);
      reload(true);
    } catch (err) {
      notify(errMsg(err), 'danger');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/buildings/${deleting._id}`);
      setData((d) => d.filter((b) => b._id !== deleting._id));
      notify(`${deleting.name} deleted`);
      setDeleting(null);
    } catch (err) {
      notify(errMsg(err), 'danger');
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fm-page">
      <PageHeader title="Buildings" subtitle="Locations people can choose when reporting an issue.">
        <Button onClick={() => open(null)}><i className="bi bi-plus-lg me-1" /> Add building</Button>
      </PageHeader>
      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? <Loader /> : (
        <Row className="g-3">
          {data.map((b) => (
            <Col key={b._id} sm={6} xl={4}>
              <div className="fm-building">
                <div className="fm-building-head">
                  <span className="fm-building-code">{b.code}</span>
                  <div className="flex-grow-1 min-w-0">
                    <h3>{b.name}</h3>
                    <p><i className={`bi ${ICONS[b.type]}`} /> {b.type}, {b.floors} floor{b.floors > 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="fm-building-stats">
                  <Link to={`/issues?building=${b._id}&status=active`}><strong className={b.activeIssues ? 'text-warning-emphasis' : ''}>{b.activeIssues}</strong> active</Link>
                  <Link to={`/issues?building=${b._id}`}><strong>{b.totalIssues}</strong> all time</Link>
                </div>
                <div className="fm-building-actions">
                  <Button size="sm" variant="outline-secondary" onClick={() => open(b)}>Edit</Button>
                  <Button size="sm" variant="link" className="text-danger" onClick={() => setDeleting(b)}>Delete</Button>
                </div>
              </div>
            </Col>
          ))}
        </Row>
      )}

      <Modal show={!!editing} onHide={() => setEditing(null)} centered>
        <Form onSubmit={save}>
          <Modal.Header closeButton><Modal.Title as="h5">{editing === 'new' ? 'Add building' : 'Edit building'}</Modal.Title></Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col xs={8}><Form.Label>Name</Form.Label><Form.Control required value={form.name} onChange={set('name')} /></Col>
              <Col xs={4}><Form.Label>Code</Form.Label><Form.Control required maxLength={6} value={form.code} onChange={set('code')} placeholder="MAB" /></Col>
              <Col xs={8}>
                <Form.Label>Type</Form.Label>
                <Form.Select value={form.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</Form.Select>
              </Col>
              <Col xs={4}><Form.Label>Floors</Form.Label><Form.Control type="number" min={1} value={form.floors} onChange={set('floors')} /></Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="link" className="text-body-secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{editing === 'new' ? 'Add building' : 'Save changes'}</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <ConfirmModal show={!!deleting} title={`Delete ${deleting?.name}?`} body="Only buildings with no issues can be deleted." onHide={() => setDeleting(null)} onConfirm={remove} busy={busy} />
    </div>
  );
}

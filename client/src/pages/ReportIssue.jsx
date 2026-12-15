import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Col, Form, Row } from 'react-bootstrap';
import api, { errMsg } from '../api/client';
import useApi from '../components/useApi';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import Panel from '../components/Panel';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, CATEGORY_ICONS, PRIORITIES, PRIORITY } from '../utils/constants';
import { compressImage } from '../utils/image';

const PRIORITY_HELP = {
  Low: 'Cosmetic or minor, no disruption',
  Medium: 'Inconvenient but usable',
  High: 'Disrupts classes or daily use',
  Critical: 'Danger to people or property',
};

export default function ReportIssue() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const notify = useToast();
  const { user } = useAuth();
  const fileRef = useRef(null);
  const { data: buildings, loading: bLoading } = useApi('/buildings');
  const [form, setForm] = useState({ title: '', description: '', category: '', priority: 'Medium', building: '', location: '', photo: '' });
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    api.get(`/issues/${id}`)
      .then(({ data: i }) => setForm({ title: i.title, description: i.description, category: i.category, priority: i.priority, building: i.building?._id || '', location: i.location, photo: i.photo }))
      .catch((err) => setError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [editing, id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) return setError('That photo is over 15 MB. Choose a smaller one.');
    setPhotoBusy(true);
    try {
      const photo = await compressImage(file);
      setForm((f) => ({ ...f, photo }));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.category) return setError('Choose what kind of problem it is.');
    if (!form.building) return setError('Choose the building.');
    if (form.title.trim().length < 5) return setError('Give the issue a short title (at least 5 characters).');
    if (form.description.trim().length < 10) return setError('Describe the problem in a sentence or two.');
    setSaving(true);
    setError('');
    try {
      const res = editing ? await api.put(`/issues/${id}`, form) : await api.post('/issues', form);
      notify(editing ? 'Issue updated' : `Issue reported as ${res.data.ticket}`);
      navigate(`/issues/${res.data._id}`, { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setSaving(false);
    }
  };

  if (loading || bLoading) return <Loader />;
  const selectedBuilding = (buildings || []).find((b) => b._id === form.building);

  return (
    <div className="fm-page fm-narrow">
      <PageHeader title={editing ? 'Edit issue' : 'Report an issue'} subtitle={editing ? '' : 'Tell the estate office what’s wrong and where. A photo helps the technician come prepared.'} />
      {error && <Alert variant="danger">{error}</Alert>}

      <Form onSubmit={submit}>
        <Panel title="What’s the problem?" className="mb-3">
          <div className="fm-cat-grid" role="radiogroup" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={form.category === c} className={form.category === c ? 'is-on' : ''} onClick={() => setForm((f) => ({ ...f, category: c }))}>
                <i className={`bi ${CATEGORY_ICONS[c]}`} />
                <span>{c}</span>
              </button>
            ))}
          </div>
          <Row className="g-3 mt-1">
            <Col xs={12}>
              <Form.Label htmlFor="title">Title</Form.Label>
              <Form.Control id="title" value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Ceiling fan not working" />
            </Col>
            <Col xs={12}>
              <Form.Label htmlFor="desc">Details</Form.Label>
              <Form.Control id="desc" as="textarea" rows={4} value={form.description} onChange={set('description')} maxLength={3000} placeholder="What’s happening, since when, and how it affects people." />
              <Form.Text>{form.description.length}/3000</Form.Text>
            </Col>
          </Row>
        </Panel>

        <Panel title="Where is it?" className="mb-3">
          <Row className="g-3">
            <Col md={7}>
              <Form.Label htmlFor="building">Building</Form.Label>
              <Form.Select id="building" value={form.building} onChange={set('building')}>
                <option value="">Choose a building</option>
                {(buildings || []).map((b) => <option key={b._id} value={b._id}>{b.name} ({b.code})</option>)}
              </Form.Select>
            </Col>
            <Col md={5}>
              <Form.Label htmlFor="loc">Floor / room</Form.Label>
              <Form.Control id="loc" value={form.location} onChange={set('location')} placeholder={selectedBuilding ? `e.g. ${selectedBuilding.code}-204` : 'e.g. Room 204'} />
            </Col>
          </Row>
        </Panel>

        <Panel title="How urgent is it?" subtitle={user.role === 'admin' || !editing ? 'The admin may adjust this after review.' : ''} className="mb-3">
          <div className="fm-priority-pick" role="radiogroup" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <button key={p} type="button" role="radio" aria-checked={form.priority === p} className={form.priority === p ? 'is-on' : ''} style={{ '--c': PRIORITY[p].color }}
                onClick={() => setForm((f) => ({ ...f, priority: p }))} disabled={editing && user.role !== 'admin'}>
                <strong>{p}</strong>
                <span>{PRIORITY_HELP[p]}</span>
                <small>Target fix: {PRIORITY[p].sla}</small>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Photo" subtitle="Optional, but it really helps" className="mb-4">
          {form.photo ? (
            <div className="fm-photo-preview">
              <img src={form.photo} alt="Preview of the uploaded issue" />
              <div className="d-flex gap-2">
                <Button size="sm" variant="outline-secondary" onClick={() => fileRef.current.click()}>Replace</Button>
                <Button size="sm" variant="outline-danger" onClick={() => setForm((f) => ({ ...f, photo: '' }))}>Remove</Button>
              </div>
            </div>
          ) : (
            <button type="button" className="fm-dropzone" onClick={() => fileRef.current.click()} disabled={photoBusy}>
              <i className="bi bi-camera" />
              <strong>{photoBusy ? 'Processing photo…' : 'Add a photo'}</strong>
              <span>JPG or PNG. On a phone you can take one with the camera.</span>
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
        </Panel>

        <div className="d-flex justify-content-end gap-2">
          <Button variant="link" className="text-body-secondary" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" size="lg" disabled={saving || photoBusy}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Submit issue'}</Button>
        </div>
      </Form>
    </div>
  );
}

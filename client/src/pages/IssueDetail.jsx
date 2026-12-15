import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import api, { errMsg } from '../api/client';
import useApi from '../components/useApi';
import Loader from '../components/Loader';
import Panel from '../components/Panel';
import Avatar from '../components/Avatar';
import ConfirmModal from '../components/ConfirmModal';
import { CategoryTag, PriorityBadge, StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PRIORITIES, ROLES, STATUS, STATUS_FLOW } from '../utils/constants';
import { dueText, fmtDate, timeAgo } from '../utils/format';
import { compressImage } from '../utils/image';

function describe(h) {
  const label = (s) => STATUS[s]?.label || s;
  switch (h.action) {
    case 'created': return 'reported this issue';
    case 'assigned': return `assigned it to ${h.to}`;
    case 'status': return `changed status from ${label(h.from)} to ${label(h.to)}`;
    case 'priority': return `changed priority from ${h.from} to ${h.to}`;
    case 'reopened': return 'reopened the issue';
    case 'feedback': return 'confirmed the fix and closed it';
    case 'edited': return 'edited the details';
    default: return h.action;
  }
}

export default function IssueDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const notify = useToast();
  const { data: issue, setData, loading, error } = useApi(`/issues/${id}`);
  const isAdmin = user.role === 'admin';
  const { data: techs } = useApi(isAdmin ? '/users/technicians' : null);

  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState('');
  const [assignee, setAssignee] = useState('');
  const [modal, setModal] = useState(null); // {type: 'status'|'reopen'|'reject'|'resolve', status}
  const [note, setNote] = useState('');
  const [resPhoto, setResPhoto] = useState('');
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [zoom, setZoom] = useState(null);
  const fileRef = useRef(null);

  const timeline = useMemo(() => {
    if (!issue) return [];
    const h = issue.history.map((x) => ({ kind: 'history', at: x.at, by: x.by, data: x }));
    const c = issue.comments.map((x) => ({ kind: 'comment', at: x.createdAt, by: x.user, data: x }));
    return [...h, ...c].sort((a, b) => new Date(a.at) - new Date(b.at));
  }, [issue]);

  if (loading) return <Loader />;
  if (error) return <Alert variant="danger">{error} <Link to="/issues">Back to issues</Link></Alert>;

  const uid = user._id;
  const isReporter = issue.reporter?._id === uid;
  const isAssignee = issue.assignee?._id === uid;
  const upvoted = issue.upvotes.includes(uid);
  const active = ['open', 'assigned', 'in_progress'].includes(issue.status);
  const stepIndex = STATUS_FLOW.indexOf(issue.status);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const res = await fn();
      if (res?.data?._id) setData(res.data);
      if (success) notify(success);
      return true;
    } catch (err) {
      notify(errMsg(err), 'danger');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (status, n = '', photo = '') => run(() => api.post(`/issues/${id}/status`, { status, note: n, resolutionPhoto: photo }), `Marked as ${STATUS[status].label.toLowerCase()}`);

  const openModal = (type, status) => {
    setNote('');
    setResPhoto('');
    setModal({ type, status });
  };

  const submitModal = async (e) => {
    e.preventDefault();
    let ok;
    if (modal.type === 'reopen') ok = await run(() => api.post(`/issues/${id}/reopen`, { note }), 'Issue reopened');
    else ok = await changeStatus(modal.status, note, resPhoto);
    if (ok) setModal(null);
  };

  const assign = () => assignee && run(() => api.post(`/issues/${id}/assign`, { assigneeId: assignee }), 'Technician assigned').then(() => setAssignee(''));

  const setPriority = (priority) => run(() => api.put(`/issues/${id}`, { priority }), `Priority set to ${priority}`);

  const toggleVote = async () => {
    try {
      const res = await api.post(`/issues/${id}/upvote`);
      setData((d) => ({ ...d, upvotes: res.data.upvoted ? [...d.upvotes, uid] : d.upvotes.filter((u) => u !== uid) }));
    } catch (err) {
      notify(errMsg(err), 'danger');
    }
  };

  const sendComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    if (await run(() => api.post(`/issues/${id}/comments`, { text: comment }))) setComment('');
  };

  const sendFeedback = async (e) => {
    e.preventDefault();
    if (!rating) return notify('Choose a star rating', 'warning');
    await run(() => api.post(`/issues/${id}/feedback`, { rating, feedback }), 'Thanks! The issue is now closed.');
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/issues/${id}`);
      notify(`${issue.ticket} deleted`);
      navigate('/issues', { replace: true });
    } catch (err) {
      notify(errMsg(err), 'danger');
      setBusy(false);
    }
  };

  const onResPhoto = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { setResPhoto(await compressImage(f)); } catch (err) { notify(err.message, 'danger'); }
    e.target.value = '';
  };

  const canEdit = isAdmin || (isReporter && issue.status === 'open');

  return (
    <div className="fm-page">
      <Link to="/issues" className="fm-back"><i className="bi bi-arrow-left" /> All issues</Link>

      {/* Work-order ticket header */}
      <section className="fm-ticket" style={{ '--c': STATUS[issue.status].color }}>
        <div className="fm-ticket-head">
          <div className="fm-ticket-tag">
            <span>Ticket</span>
            <strong>{issue.ticket}</strong>
          </div>
          <div className="fm-ticket-headline">
            <h1>{issue.title}</h1>
            <div className="fm-ticket-meta">
              <CategoryTag category={issue.category} />
              <span><i className="bi bi-geo-alt" /> {issue.building?.name}{issue.location ? `, ${issue.location}` : ''}</span>
              <span><i className="bi bi-clock" /> Reported {timeAgo(issue.createdAt)}</span>
            </div>
          </div>
          <span className="fm-stamp fm-stamp-lg" style={{ '--c': STATUS[issue.status].color }}>{STATUS[issue.status].label}</span>
        </div>

        {issue.status !== 'rejected' && (
          <ol className="fm-steps" aria-label="Progress">
            {STATUS_FLOW.map((s, i) => (
              <li key={s} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-current' : ''}>
                <span className="fm-step-dot">{i < stepIndex ? <i className="bi bi-check" /> : i + 1}</span>
                <span className="fm-step-label">{STATUS[s].label}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <Row className="g-3">
        <Col lg={8}>
          <Panel title="Details" className="mb-3">
            <p className="fm-description">{issue.description}</p>
            {(issue.photo || issue.resolutionPhoto) && (
              <div className="fm-photos">
                {issue.photo && (
                  <figure>
                    <button type="button" onClick={() => setZoom(issue.photo)} aria-label="Enlarge reported photo"><img src={issue.photo} alt="Reported problem" /></button>
                    <figcaption>Reported</figcaption>
                  </figure>
                )}
                {issue.resolutionPhoto && (
                  <figure>
                    <button type="button" onClick={() => setZoom(issue.resolutionPhoto)} aria-label="Enlarge fix photo"><img src={issue.resolutionPhoto} alt="After the fix" /></button>
                    <figcaption>After the fix</figcaption>
                  </figure>
                )}
              </div>
            )}
            <div className="fm-detail-foot">
              <button type="button" className={`fm-vote fm-vote-lg ${upvoted ? 'is-on' : ''}`} onClick={toggleVote} aria-pressed={upvoted}>
                <i className={`bi ${upvoted ? 'bi-hand-thumbs-up-fill' : 'bi-hand-thumbs-up'}`} />
                {upvoted ? 'You have this problem too' : 'I have this problem too'}
                <span className="fm-vote-count">{issue.upvotes.length}</span>
              </button>
              {canEdit && (
                <div className="d-flex gap-2">
                  <Link to={`/issues/${id}/edit`} className="btn btn-outline-secondary btn-sm"><i className="bi bi-pencil me-1" /> Edit</Link>
                  <Button variant="outline-danger" size="sm" onClick={() => setConfirmDelete(true)}><i className="bi bi-trash me-1" /> Delete</Button>
                </div>
              )}
            </div>
          </Panel>

          {/* Reporter: confirm the fix */}
          {isReporter && issue.status === 'resolved' && (
            <Panel title="Is it fixed?" subtitle="Rate the work to close the issue, or reopen it if the problem is still there." className="mb-3 fm-panel-highlight">
              <Form onSubmit={sendFeedback}>
                <div className="fm-stars" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className={n <= rating ? 'is-on' : ''}>
                      <i className={`bi ${n <= rating ? 'bi-star-fill' : 'bi-star'}`} />
                    </button>
                  ))}
                </div>
                <Form.Control as="textarea" rows={2} className="my-2" placeholder="Anything to add? (optional)" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                <div className="d-flex gap-2 flex-wrap">
                  <Button type="submit" disabled={busy}>Confirm fix and close</Button>
                  <Button variant="outline-danger" onClick={() => openModal('reopen')}>It’s not fixed</Button>
                </div>
              </Form>
            </Panel>
          )}

          <Panel title="Activity" subtitle={`${issue.comments.length} comment${issue.comments.length === 1 ? '' : 's'}`}>
            <ol className="fm-timeline">
              {timeline.map((t, idx) => (
                <li key={idx} className={`is-${t.kind}`}>
                  {t.kind === 'comment' ? (
                    <div className="fm-comment">
                      <Avatar name={t.by?.name} size={32} />
                      <div className="fm-comment-body">
                        <div className="fm-comment-head">
                          <strong>{t.by?.name || 'Deleted user'}</strong>
                          {t.by?.role && t.by.role !== 'student' && <span className="fm-role">{ROLES[t.by.role]?.label}</span>}
                          <span className="text-body-secondary small">{timeAgo(t.at)}</span>
                        </div>
                        <p>{t.data.text}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="fm-event">
                      <span className="fm-event-dot" style={{ '--c': STATUS[t.data.to]?.color || '#8c96a0' }} />
                      <div>
                        <strong>{t.by?.name || 'System'}</strong> {describe(t.data)}
                        <span className="text-body-secondary small"> · {fmtDate(t.at)}</span>
                        {t.data.note && <div className="fm-event-note">{t.data.note}</div>}
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ol>
            <Form onSubmit={sendComment} className="fm-comment-form">
              <Avatar name={user.name} size={32} />
              <Form.Control as="textarea" rows={2} placeholder="Add a comment or update…" value={comment} onChange={(e) => setComment(e.target.value)} aria-label="Comment" />
              <Button type="submit" disabled={busy || !comment.trim()}>Post</Button>
            </Form>
          </Panel>
        </Col>

        <Col lg={4}>
          {/* Technician actions */}
          {isAssignee && active && user.role === 'technician' && (
            <Panel title="Your task" className="mb-3 fm-panel-highlight">
              <p className="small text-body-secondary">{dueText(issue.dueAt)} (target for {issue.priority.toLowerCase()} priority).</p>
              <div className="d-grid gap-2">
                {issue.status === 'assigned' && <Button onClick={() => changeStatus('in_progress')} disabled={busy}><i className="bi bi-play-fill me-1" /> Start work</Button>}
                <Button variant="success" onClick={() => openModal('resolve', 'resolved')} disabled={busy}><i className="bi bi-check2-circle me-1" /> Mark as resolved</Button>
              </div>
            </Panel>
          )}

          {/* Admin actions */}
          {isAdmin && (
            <Panel title="Manage" className="mb-3 fm-panel-highlight">
              {!['closed', 'rejected'].includes(issue.status) && (
                <Form.Group className="mb-3">
                  <Form.Label>{issue.assignee ? 'Reassign technician' : 'Assign a technician'}</Form.Label>
                  <div className="d-flex gap-2">
                    <Form.Select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                      <option value="">Choose…</option>
                      {(techs || []).map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.name}{t.specialization ? ` (${t.specialization})` : ''}, {t.activeTasks} active{t.specialization === issue.category ? ' ★' : ''}
                        </option>
                      ))}
                    </Form.Select>
                    <Button onClick={assign} disabled={!assignee || busy}>Assign</Button>
                  </div>
                  <Form.Text>★ matches this category</Form.Text>
                </Form.Group>
              )}
              <Form.Group className="mb-3">
                <Form.Label>Priority</Form.Label>
                <Form.Select value={issue.priority} onChange={(e) => setPriority(e.target.value)} disabled={busy}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </Form.Select>
              </Form.Group>
              <div className="d-grid gap-2">
                {issue.status === 'assigned' && <Button variant="outline-primary" onClick={() => changeStatus('in_progress')} disabled={busy}>Mark in progress</Button>}
                {['assigned', 'in_progress'].includes(issue.status) && <Button variant="outline-success" onClick={() => openModal('resolve', 'resolved')} disabled={busy}>Mark as resolved</Button>}
                {issue.status === 'resolved' && <Button variant="outline-secondary" onClick={() => changeStatus('closed', 'Closed by admin')} disabled={busy}>Close without rating</Button>}
                {active && <Button variant="outline-danger" onClick={() => openModal('reject', 'rejected')} disabled={busy}>Reject issue</Button>}
                {['resolved', 'closed', 'rejected'].includes(issue.status) && <Button variant="outline-warning" onClick={() => openModal('reopen')} disabled={busy}>Reopen</Button>}
              </div>
            </Panel>
          )}

          {isReporter && ['closed', 'rejected'].includes(issue.status) && !isAdmin && (
            <Panel className="mb-3">
              <p className="small text-body-secondary mb-2">Problem came back?</p>
              <Button variant="outline-warning" size="sm" onClick={() => openModal('reopen')}>Reopen this issue</Button>
            </Panel>
          )}

          <Panel title="Summary">
            <dl className="fm-facts">
              <div><dt>Status</dt><dd><StatusBadge status={issue.status} /></dd></div>
              <div><dt>Priority</dt><dd><PriorityBadge priority={issue.priority} /></dd></div>
              {active && issue.dueAt && (
                <div><dt>Target</dt><dd className={issue.overdue ? 'text-danger fw-semibold' : ''}>{dueText(issue.dueAt)}<small>{fmtDate(issue.dueAt)}</small></dd></div>
              )}
              <div>
                <dt>Reported by</dt>
                <dd className="fm-person"><Avatar name={issue.reporter?.name} size={26} /><span>{issue.reporter?.name}<small>{ROLES[issue.reporter?.role]?.label}{issue.reporter?.department ? `, ${issue.reporter.department}` : ''}</small></span></dd>
              </div>
              <div>
                <dt>Technician</dt>
                <dd>
                  {issue.assignee ? (
                    <span className="fm-person"><Avatar name={issue.assignee.name} size={26} /><span>{issue.assignee.name}<small>{issue.assignee.specialization}{issue.assignee.phone ? `, ${issue.assignee.phone}` : ''}</small></span></span>
                  ) : <span className="text-body-secondary">Not assigned yet</span>}
                </dd>
              </div>
              {issue.resolvedAt && <div><dt>Resolved</dt><dd>{fmtDate(issue.resolvedAt)}</dd></div>}
              {issue.rating && (
                <div><dt>Rating</dt><dd className="fm-rating">{'★'.repeat(issue.rating)}<span>{'★'.repeat(5 - issue.rating)}</span>{issue.feedback && <small>“{issue.feedback}”</small>}</dd></div>
              )}
            </dl>
          </Panel>
        </Col>
      </Row>

      {/* Note modal for resolve / reject / reopen */}
      <Modal show={!!modal} onHide={() => setModal(null)} centered>
        <Form onSubmit={submitModal}>
          <Modal.Header closeButton>
            <Modal.Title as="h5">
              {modal?.type === 'resolve' && 'Mark as resolved'}
              {modal?.type === 'reject' && 'Reject this issue'}
              {modal?.type === 'reopen' && 'Reopen this issue'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Label htmlFor="note">
              {modal?.type === 'resolve' && 'What did you fix?'}
              {modal?.type === 'reject' && 'Reason (the reporter will see this)'}
              {modal?.type === 'reopen' && 'What’s still wrong?'}
            </Form.Label>
            <Form.Control id="note" as="textarea" rows={3} required value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
            {modal?.type === 'resolve' && (
              <div className="mt-3">
                {resPhoto ? (
                  <div className="fm-photo-preview fm-photo-preview-sm">
                    <img src={resPhoto} alt="After the fix" />
                    <Button size="sm" variant="outline-danger" onClick={() => setResPhoto('')}>Remove photo</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline-secondary" onClick={() => fileRef.current.click()}><i className="bi bi-camera me-1" /> Add an “after” photo</Button>
                )}
                <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onResPhoto} />
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="link" className="text-body-secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" variant={modal?.type === 'reject' ? 'danger' : modal?.type === 'resolve' ? 'success' : 'primary'} disabled={busy}>
              {modal?.type === 'resolve' && 'Mark as resolved'}
              {modal?.type === 'reject' && 'Reject issue'}
              {modal?.type === 'reopen' && 'Reopen issue'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <ConfirmModal show={confirmDelete} title={`Delete ${issue.ticket}?`} body="This permanently removes the issue, its photos and comments." onHide={() => setConfirmDelete(false)} onConfirm={remove} busy={busy} />

      <Modal show={!!zoom} onHide={() => setZoom(null)} centered size="lg">
        <Modal.Header closeButton />
        <Modal.Body className="p-0 text-center bg-dark"><img src={zoom || ''} alt="Enlarged" className="img-fluid" /></Modal.Body>
      </Modal>
    </div>
  );
}

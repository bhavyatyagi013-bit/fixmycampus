import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, Button, Col, Form, InputGroup, Pagination, Row } from 'react-bootstrap';
import api from '../api/client';
import useApi from '../components/useApi';
import Loader from '../components/Loader';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Avatar from '../components/Avatar';
import { CategoryTag, PriorityBadge, StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, PRIORITIES, STATUS } from '../utils/constants';
import { dueText, timeAgo } from '../utils/format';

const SCOPES = {
  all: 'All issues',
  mine: 'Reported by me',
  assigned: 'Assigned to me',
  unassigned: 'Unassigned',
  overdue: 'Overdue',
};

export default function Issues() {
  const { user } = useAuth();
  const notify = useToast();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const { data: buildings } = useApi('/buildings');

  const query = Object.fromEntries(params.entries());
  const scope = query.scope || 'all';
  const { data, setData, loading, error } = useApi('/issues', { ...query, limit: 15 });

  // debounce search box -> URL
  useEffect(() => {
    const t = setTimeout(() => {
      if ((params.get('q') || '') !== search) update({ q: search });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function update(changes) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  }

  const scopes = ['all', ...(user.role === 'technician' ? ['assigned'] : []), ...(user.role !== 'technician' ? ['mine'] : []), ...(user.role === 'admin' ? ['unassigned'] : []), 'overdue'];
  const filtersOn = ['status', 'category', 'priority', 'building', 'q'].some((k) => params.get(k));

  const upvote = async (e, issue) => {
    e.preventDefault();
    try {
      const res = await api.post(`/issues/${issue._id}/upvote`);
      setData((d) => ({ ...d, items: d.items.map((i) => (i._id === issue._id ? { ...i, upvoted: res.data.upvoted, upvoteCount: res.data.upvotes } : i)) }));
    } catch {
      notify('Couldn’t save your vote', 'danger');
    }
  };

  const title = scope === 'assigned' ? 'My tasks' : scope === 'mine' ? 'My reports' : SCOPES[scope];

  return (
    <div className="fm-page">
      <PageHeader title={title} subtitle={data ? `${data.total} issue${data.total === 1 ? '' : 's'}` : ' '}>
        <Link to="/issues/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1" /> Report an issue</Link>
      </PageHeader>

      <div className="fm-scopes" role="tablist">
        {scopes.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={scope === s} className={scope === s ? 'is-on' : ''} onClick={() => update({ scope: s === 'all' ? '' : s })}>
            {s === 'assigned' ? 'My tasks' : s === 'mine' ? 'My reports' : SCOPES[s]}
          </button>
        ))}
      </div>

      <div className="fm-filters">
        <Row className="g-2">
          <Col xs={12} lg={4}>
            <InputGroup>
              <InputGroup.Text><i className="bi bi-search" /></InputGroup.Text>
              <Form.Control placeholder="Search title, room or ticket no." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search issues" />
            </InputGroup>
          </Col>
          <Col xs={6} md={3} lg={2}>
            <Form.Select value={query.status || ''} onChange={(e) => update({ status: e.target.value })} aria-label="Status">
              <option value="">Any status</option>
              <option value="active">Active (not fixed)</option>
              {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Form.Select>
          </Col>
          <Col xs={6} md={3} lg={2}>
            <Form.Select value={query.category || ''} onChange={(e) => update({ category: e.target.value })} aria-label="Category">
              <option value="">Any category</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Form.Select>
          </Col>
          <Col xs={6} md={3} lg={2}>
            <Form.Select value={query.building || ''} onChange={(e) => update({ building: e.target.value })} aria-label="Building">
              <option value="">Any building</option>
              {(buildings || []).map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
            </Form.Select>
          </Col>
          <Col xs={6} md={3} lg={2}>
            <Form.Select value={query.priority || ''} onChange={(e) => update({ priority: e.target.value })} aria-label="Priority">
              <option value="">Any priority</option>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </Form.Select>
          </Col>
        </Row>
        <div className="fm-filters-foot">
          <Form.Select size="sm" value={query.sort || 'newest'} onChange={(e) => update({ sort: e.target.value })} aria-label="Sort" className="w-auto">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="priority">Highest priority</option>
            <option value="upvotes">Most “me too” votes</option>
            <option value="due">Due soonest</option>
          </Form.Select>
          {filtersOn && (
            <Button variant="link" size="sm" onClick={() => { setSearch(''); setParams(scope === 'all' ? {} : { scope }); }}>
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {loading ? <Loader /> : data.items.length === 0 ? (
        <EmptyState
          icon="bi-search"
          title={filtersOn ? 'No issues match these filters' : scope === 'assigned' ? 'No tasks assigned to you' : 'No issues here yet'}
          text={filtersOn ? 'Try removing a filter or searching for something else.' : 'Reported issues will appear in this list.'}
          action={!filtersOn && scope !== 'assigned' && <Link to="/issues/new" className="btn btn-primary">Report an issue</Link>}
        />
      ) : (
        <>
          <div className="fm-ticket-list">
            {data.items.map((i) => (
              <Link key={i._id} to={`/issues/${i._id}`} className={`fm-ticket-row ${i.overdue ? 'is-overdue' : ''}`} style={{ '--c': STATUS[i.status].color }}>
                <div className="fm-ticket-stub">
                  <span className="fm-ticket-no">{i.ticket}</span>
                  <span className="fm-ticket-age">{timeAgo(i.createdAt)}</span>
                </div>
                <div className="fm-ticket-main">
                  <div className="fm-ticket-title">{i.title}</div>
                  <div className="fm-ticket-meta">
                    <CategoryTag category={i.category} />
                    <span><i className="bi bi-geo-alt" /> {i.building?.name}{i.location ? `, ${i.location}` : ''}</span>
                    {i.overdue && <span className="text-danger fw-semibold"><i className="bi bi-alarm" /> {dueText(i.dueAt)}</span>}
                  </div>
                </div>
                <div className="fm-ticket-side">
                  <StatusBadge status={i.status} />
                  <PriorityBadge priority={i.priority} />
                </div>
                <div className="fm-ticket-end">
                  {i.assignee ? (
                    <span className="fm-assignee" title={`Assigned to ${i.assignee.name}`}><Avatar name={i.assignee.name} size={26} /><span className="d-none d-xl-inline">{i.assignee.name.split(' ')[0]}</span></span>
                  ) : <span className="fm-assignee text-body-secondary small">Unassigned</span>}
                  <button type="button" className={`fm-vote ${i.upvoted ? 'is-on' : ''}`} onClick={(e) => upvote(e, i)} aria-pressed={i.upvoted} aria-label="Me too">
                    <i className={`bi ${i.upvoted ? 'bi-hand-thumbs-up-fill' : 'bi-hand-thumbs-up'}`} /> {i.upvoteCount}
                  </button>
                  <span className="fm-comments"><i className="bi bi-chat" /> {i.commentCount}</span>
                </div>
              </Link>
            ))}
          </div>

          {data.pages > 1 && (
            <Pagination className="justify-content-center mt-4">
              <Pagination.Prev disabled={data.page <= 1} onClick={() => update({ page: data.page - 1 })} />
              {Array.from({ length: data.pages }, (_, n) => n + 1)
                .filter((n) => n === 1 || n === data.pages || Math.abs(n - data.page) <= 1)
                .map((n, idx, arr) => (
                  <span key={n} className="d-flex">
                    {idx > 0 && n - arr[idx - 1] > 1 && <Pagination.Ellipsis disabled />}
                    <Pagination.Item active={n === data.page} onClick={() => update({ page: n })}>{n}</Pagination.Item>
                  </span>
                ))}
              <Pagination.Next disabled={data.page >= data.pages} onClick={() => update({ page: data.page + 1 })} />
            </Pagination>
          )}
        </>
      )}
    </div>
  );
}

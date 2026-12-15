import { Link } from 'react-router-dom';
import { Alert, Button, ButtonGroup, Col, Row } from 'react-bootstrap';
import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useApi from '../components/useApi';
import Loader from '../components/Loader';
import Panel from '../components/Panel';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import ChartTooltip from '../components/ChartTooltip';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { STATUS } from '../utils/constants';
import { fmtHours, shortDate } from '../utils/format';

const GRID = '#e4e8ec';
const TICK = { fill: '#66727f', fontSize: 12 };

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const isTech = user.role === 'technician';
  const [scope, setScope] = useState(isAdmin ? 'all' : 'mine');
  const { data, loading, error } = useApi('/stats', { scope });

  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const mineLabel = isTech ? 'My tasks' : 'My reports';
  const listScope = scope === 'mine' ? (isTech ? 'assigned' : 'mine') : 'all';

  return (
    <div className="fm-page">
      <div className="fm-page-header">
        <div>
          <h1>{hello}, {user.name.split(' ')[0]}</h1>
          <p>
            {isAdmin && 'Campus-wide view of every reported issue.'}
            {isTech && 'Your assigned work, with deadlines based on priority.'}
            {!isAdmin && !isTech && 'Track what you’ve reported, or see the whole campus.'}
          </p>
        </div>
        {!isAdmin && (
          <ButtonGroup size="sm">
            <Button variant={scope === 'mine' ? 'primary' : 'outline-secondary'} onClick={() => setScope('mine')}>{mineLabel}</Button>
            <Button variant={scope === 'all' ? 'primary' : 'outline-secondary'} onClick={() => setScope('all')}>Whole campus</Button>
          </ButtonGroup>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {loading || !data ? <Loader /> : data.totals.total === 0 ? (
        <EmptyState
          icon="bi-clipboard"
          title={isTech ? 'No tasks assigned to you yet' : 'Nothing reported yet'}
          text={isTech ? 'Issues the admin assigns to you will show up here.' : 'Spotted a broken light, a leaking tap or slow Wi‑Fi? Report it and track the fix.'}
          action={!isTech && <Link to="/issues/new" className="btn btn-primary">Report an issue</Link>}
        />
      ) : (
        <>
          <Row className="g-3 mb-3">
            <Col xs={6} xl={3}>
              <StatCard label="Active issues" value={data.totals.active} icon="bi-exclamation-diamond" color="#e8590c"
                hint={`${data.totals.open} open, ${data.totals.inProgress} in progress`} to={`/issues?status=active&scope=${listScope}`} />
            </Col>
            <Col xs={6} xl={3}>
              <StatCard label="Overdue" value={data.totals.overdue} icon="bi-alarm" color="#c92a2a"
                hint="Past their target fix time" to={`/issues?scope=overdue`} />
            </Col>
            <Col xs={6} xl={3}>
              <StatCard label="Resolved" value={`${data.resolutionRate}%`} icon="bi-check2-circle" color="#2b8a3e"
                hint={data.onTimeRate != null ? `${data.onTimeRate}% fixed on time` : 'No fixes yet'} />
            </Col>
            <Col xs={6} xl={3}>
              {isAdmin ? (
                <StatCard label="Waiting for a technician" value={data.totals.unassigned} icon="bi-person-plus" color="#7048e8"
                  hint={`${data.totals.critical} critical active`} to="/issues?scope=unassigned" />
              ) : (
                <StatCard label="Average fix time" value={fmtHours(data.avgResolutionHours)} icon="bi-stopwatch" color="#1c7ed6"
                  hint={data.avgRating ? `${data.avgRating}★ average rating` : 'No ratings yet'} />
              )}
            </Col>
          </Row>

          <Row className="g-3">
            <Col lg={8}>
              <Panel title="Last 30 days" subtitle="Issues reported and resolved each day">
                <div style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <AreaChart data={data.trend} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gRep" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e8590c" stopOpacity={0.3} /><stop offset="100%" stopColor="#e8590c" stopOpacity={0} /></linearGradient>
                        <linearGradient id="gRes" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2b8a3e" stopOpacity={0.3} /><stop offset="100%" stopColor="#2b8a3e" stopOpacity={0} /></linearGradient>
                      </defs>
                      <CartesianGrid stroke={GRID} vertical={false} />
                      <XAxis dataKey="date" tickFormatter={shortDate} tick={TICK} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                      <Tooltip content={<ChartTooltip labelFormatter={shortDate} />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
                      <Area type="monotone" dataKey="reported" name="Reported" stroke="#e8590c" strokeWidth={2} fill="url(#gRep)" />
                      <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#2b8a3e" strokeWidth={2} fill="url(#gRes)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </Col>
            <Col lg={4}>
              <Panel title="By status">
                <div style={{ height: 180 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={data.byStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2} stroke="none">
                        {data.byStatus.map((s) => <Cell key={s.key} fill={STATUS[s.key].color} />)}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="fm-legend">
                  {data.byStatus.map((s) => (
                    <li key={s.key}>
                      <Link to={`/issues?status=${s.key}&scope=${listScope}`}><span className="fm-dot" style={{ background: STATUS[s.key].color }} />{s.name}</Link>
                      <strong>{s.value}</strong>
                    </li>
                  ))}
                </ul>
              </Panel>
            </Col>

            <Col lg={6}>
              <Panel title="By category" subtitle="Active and resolved">
                <div style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={data.byCategory} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                      <CartesianGrid stroke={GRID} vertical={false} />
                      <XAxis dataKey="name" tick={{ ...TICK, fontSize: 11 }} axisLine={false} tickLine={false} interval={0} angle={-25} textAnchor="end" height={60} />
                      <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{ fill: '#f1f3f5' }} content={<ChartTooltip />} />
                      <Bar dataKey="active" name="Active" stackId="a" fill="#e8590c" />
                      <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#2b8a3e" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </Col>
            <Col lg={6}>
              <Panel title="Buildings with the most active issues">
                {data.byBuilding.length === 0 ? <EmptyState icon="bi-building" title="No data" /> : (
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer>
                      <BarChart data={data.byBuilding} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
                        <CartesianGrid stroke={GRID} horizontal={false} />
                        <XAxis type="number" allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                        <YAxis type="category" dataKey="name" width={130} tick={{ fill: '#1f2a37', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: '#f1f3f5' }} content={<ChartTooltip />} />
                        <Bar dataKey="active" name="Active" fill="#2b4c7e" radius={[0, 5, 5, 0]} barSize={14} />
                        <Bar dataKey="total" name="All time" fill="#c5cdd6" radius={[0, 5, 5, 0]} barSize={14} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Panel>
            </Col>

            <Col lg={isAdmin ? 7 : 12}>
              <Panel title="Needs attention" subtitle="Active issues with the most “me too” votes" action={<Link to={`/issues?status=active&sort=upvotes&scope=${listScope}`} className="fm-link">See all</Link>}>
                {data.hotIssues.length === 0 ? (
                  <EmptyState icon="bi-emoji-smile" title="No active issues" text="Everything reported here has been dealt with." />
                ) : (
                  <ul className="fm-hot">
                    {data.hotIssues.map((i) => (
                      <li key={i._id}>
                        <Link to={`/issues/${i._id}`}>
                          <span className="fm-ticket-no">{i.ticket}</span>
                          <span className="fm-hot-main">
                            <strong>{i.title}</strong>
                            <small>{i.building}{i.overdue && <span className="text-danger fw-semibold"> · Overdue</span>}</small>
                          </span>
                          <span className="d-none d-md-inline"><PriorityBadge priority={i.priority} /></span>
                          <StatusBadge status={i.status} />
                          <span className="fm-votes"><i className="bi bi-hand-thumbs-up" /> {i.upvotes}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </Col>
            {isAdmin && (
              <Col lg={5}>
                <Panel title="Technician workload" action={<Link to="/users" className="fm-link">Manage</Link>}>
                  {data.technicians.length === 0 ? <EmptyState icon="bi-person-gear" title="No assignments yet" /> : (
                    <div style={{ height: Math.max(180, data.technicians.length * 52) }}>
                      <ResponsiveContainer>
                        <BarChart data={data.technicians} layout="vertical" margin={{ top: 0, right: 12, left: 4, bottom: 0 }}>
                          <CartesianGrid stroke={GRID} horizontal={false} />
                          <XAxis type="number" allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                          <YAxis type="category" dataKey="name" width={100} tick={{ fill: '#1f2a37', fontSize: 12 }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ fill: '#f1f3f5' }} content={<ChartTooltip />} />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
                          <Bar dataKey="active" name="Active" stackId="t" fill="#1c7ed6" />
                          <Bar dataKey="resolved" name="Resolved" stackId="t" fill="#2b8a3e" radius={[0, 5, 5, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Panel>
              </Col>
            )}
          </Row>
        </>
      )}
    </div>
  );
}

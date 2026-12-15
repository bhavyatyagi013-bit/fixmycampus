const router = require('express').Router();
const Issue = require('../models/Issue');
const ah = require('../utils/asyncHandler');
const { CATEGORIES, PRIORITIES, ACTIVE_STATUSES } = require('../utils/constants');

const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

router.get('/', ah(async (req, res) => {
  const role = req.user.role;
  // Default scope: admin -> campus, technician -> assigned to me, others -> reported by me
  const scope = req.query.scope || (role === 'admin' ? 'all' : 'mine');
  const filter = {};
  if (scope === 'mine') {
    if (role === 'technician') filter.assignee = req.user._id;
    else filter.reporter = req.user._id;
  }

  const issues = await Issue.find(filter)
    .select('ticketNo title status priority category building assignee createdAt resolvedAt dueAt rating upvotes')
    .populate('building', 'name code')
    .populate('assignee', 'name')
    .lean();

  const now = new Date();
  const count = (fn) => issues.filter(fn).length;
  const isActive = (i) => ACTIVE_STATUSES.includes(i.status);

  const resolvedTimes = issues.filter((i) => i.resolvedAt).map((i) => (new Date(i.resolvedAt) - new Date(i.createdAt)) / 3600000);
  const ratings = issues.filter((i) => i.rating).map((i) => i.rating);
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);

  // 30-day trend
  const trend = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    trend.push({ date: dayKey(d), reported: 0, resolved: 0 });
  }
  const tIndex = Object.fromEntries(trend.map((t, i) => [t.date, i]));
  issues.forEach((i) => {
    const c = tIndex[dayKey(new Date(i.createdAt))];
    if (c !== undefined) trend[c].reported += 1;
    if (i.resolvedAt) {
      const r = tIndex[dayKey(new Date(i.resolvedAt))];
      if (r !== undefined) trend[r].resolved += 1;
    }
  });

  const byBuilding = {};
  issues.forEach((i) => {
    if (!i.building) return;
    const k = i.building.name;
    byBuilding[k] = byBuilding[k] || { name: k, code: i.building.code, active: 0, total: 0 };
    byBuilding[k].total += 1;
    if (isActive(i)) byBuilding[k].active += 1;
  });

  const techLoad = {};
  issues.forEach((i) => {
    if (!i.assignee) return;
    const k = i.assignee.name;
    techLoad[k] = techLoad[k] || { name: k, active: 0, resolved: 0 };
    if (isActive(i)) techLoad[k].active += 1;
    if (['resolved', 'closed'].includes(i.status)) techLoad[k].resolved += 1;
  });

  const resolvedCount = count((i) => ['resolved', 'closed'].includes(i.status));
  const onTime = issues.filter((i) => i.resolvedAt && i.dueAt && new Date(i.resolvedAt) <= new Date(i.dueAt)).length;

  res.json({
    scope,
    totals: {
      total: issues.length,
      open: count((i) => i.status === 'open'),
      assigned: count((i) => i.status === 'assigned'),
      inProgress: count((i) => i.status === 'in_progress'),
      resolved: count((i) => i.status === 'resolved'),
      closed: count((i) => i.status === 'closed'),
      rejected: count((i) => i.status === 'rejected'),
      active: count(isActive),
      overdue: count((i) => isActive(i) && i.dueAt && new Date(i.dueAt) < now),
      unassigned: count((i) => i.status === 'open' && !i.assignee),
      critical: count((i) => isActive(i) && i.priority === 'Critical'),
    },
    resolutionRate: issues.length ? Math.round((resolvedCount / issues.length) * 100) : 0,
    onTimeRate: resolvedTimes.length ? Math.round((onTime / resolvedTimes.length) * 100) : null,
    avgResolutionHours: resolvedTimes.length ? Math.round(avg(resolvedTimes) * 10) / 10 : null,
    avgRating: ratings.length ? Math.round(avg(ratings) * 10) / 10 : null,
    ratingsCount: ratings.length,
    byStatus: [
      { key: 'open', name: 'Open', value: count((i) => i.status === 'open') },
      { key: 'assigned', name: 'Assigned', value: count((i) => i.status === 'assigned') },
      { key: 'in_progress', name: 'In progress', value: count((i) => i.status === 'in_progress') },
      { key: 'resolved', name: 'Resolved', value: count((i) => i.status === 'resolved') },
      { key: 'closed', name: 'Closed', value: count((i) => i.status === 'closed') },
      { key: 'rejected', name: 'Rejected', value: count((i) => i.status === 'rejected') },
    ].filter((s) => s.value > 0),
    byCategory: CATEGORIES.map((c) => ({
      name: c,
      active: count((i) => i.category === c && isActive(i)),
      resolved: count((i) => i.category === c && ['resolved', 'closed'].includes(i.status)),
    })).filter((c) => c.active + c.resolved > 0),
    byPriority: PRIORITIES.map((p) => ({ name: p, value: count((i) => i.priority === p && isActive(i)) })),
    byBuilding: Object.values(byBuilding).sort((a, b) => b.active - a.active || b.total - a.total).slice(0, 8),
    technicians: Object.values(techLoad).sort((a, b) => b.active - a.active),
    trend,
    hotIssues: issues
      .filter(isActive)
      .sort((a, b) => b.upvotes.length - a.upvotes.length || PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority))
      .slice(0, 5)
      .map((i) => ({
        _id: i._id, ticket: `FMC-${String(i.ticketNo).padStart(4, '0')}`, title: i.title, priority: i.priority,
        status: i.status, upvotes: i.upvotes.length, building: i.building?.name,
        overdue: i.dueAt && new Date(i.dueAt) < now,
      })),
  });
}));

module.exports = router;

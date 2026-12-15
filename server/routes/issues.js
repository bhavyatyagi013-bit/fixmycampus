const router = require('express').Router();
const Issue = require('../models/Issue');
const User = require('../models/User');
const Building = require('../models/Building');
const Counter = require('../models/Counter');
const ah = require('../utils/asyncHandler');
const { authorize } = require('../middleware/auth');
const { notify, adminIds } = require('../utils/notify');
const { CATEGORIES, PRIORITIES, STATUSES, STATUS_LABELS, ACTIVE_STATUSES } = require('../utils/constants');

const POPULATE = [
  { path: 'reporter', select: 'name email role department' },
  { path: 'assignee', select: 'name email role specialization phone' },
  { path: 'building', select: 'name code type' },
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function loadIssue(req, res) {
  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    res.status(404).json({ message: 'Issue not found' });
    return null;
  }
  return issue;
}

async function sendFull(res, id, code = 200) {
  const issue = await Issue.findById(id)
    .populate(POPULATE)
    .populate('comments.user', 'name role')
    .populate('history.by', 'name role');
  res.status(code).json(issue);
}

const label = (s) => STATUS_LABELS[s] || s;

// ---------- List ----------
router.get('/', ah(async (req, res) => {
  const { status, category, priority, building, q, scope, sort = 'newest' } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const filter = {};

  if (status === 'active') filter.status = { $in: ACTIVE_STATUSES };
  else if (STATUSES.includes(status)) filter.status = status;
  if (CATEGORIES.includes(category)) filter.category = category;
  if (PRIORITIES.includes(priority)) filter.priority = priority;
  if (building) filter.building = building;
  if (scope === 'mine') filter.reporter = req.user._id;
  if (scope === 'assigned') filter.assignee = req.user._id;
  if (scope === 'unassigned') filter.assignee = null;
  if (scope === 'overdue') {
    filter.status = { $in: ACTIVE_STATUSES };
    filter.dueAt = { $lt: new Date() };
  }
  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    const num = Number(q.replace(/[^0-9]/g, ''));
    filter.$or = [{ title: rx }, { description: rx }, { location: rx }];
    if (num) filter.$or.push({ ticketNo: num });
  }

  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    priority: { priorityRank: -1, createdAt: -1 },
    upvotes: { upvoteCount: -1, createdAt: -1 },
    due: { dueAt: 1 },
  };

  const pipeline = [
    { $match: filter },
    {
      $addFields: {
        upvoteCount: { $size: '$upvotes' },
        commentCount: { $size: '$comments' },
        priorityRank: { $indexOfArray: [PRIORITIES, '$priority'] },
      },
    },
    { $sort: sorts[sort] || sorts.newest },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }, { $project: { photo: 0, resolutionPhoto: 0, comments: 0, history: 0 } }],
        total: [{ $count: 'n' }],
      },
    },
  ];

  const [result] = await Issue.aggregate(pipeline);
  const items = await Issue.populate(result.items, POPULATE);
  const now = new Date();
  res.json({
    items: items.map((i) => ({
      ...i,
      ticket: `FMC-${String(i.ticketNo).padStart(4, '0')}`,
      overdue: ACTIVE_STATUSES.includes(i.status) && i.dueAt && new Date(i.dueAt) < now,
      upvoted: i.upvotes.some((u) => String(u) === String(req.user._id)),
    })),
    total: result.total[0]?.n || 0,
    page,
    pages: Math.max(1, Math.ceil((result.total[0]?.n || 0) / limit)),
  });
}));

// ---------- Create ----------
router.post('/', ah(async (req, res) => {
  const { title, description, category, priority, building, location, photo } = req.body;
  if (!title || !description) return res.status(400).json({ message: 'Add a title and a description' });
  if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Choose a category' });
  if (!building || !(await Building.exists({ _id: building }))) return res.status(400).json({ message: 'Choose a building' });
  if (photo && photo.length > 3_000_000) return res.status(400).json({ message: 'Photo is too large. Use an image under 2 MB.' });

  const issue = new Issue({
    ticketNo: await Counter.next('issue'),
    title, description, category,
    priority: PRIORITIES.includes(priority) ? priority : 'Medium',
    building, location, photo,
    reporter: req.user._id,
    history: [{ action: 'created', to: 'open', by: req.user._id }],
  });
  issue.createdAt = new Date();
  issue.setDueDate();
  await issue.save();

  await notify(await adminIds(), {
    title: `New ${issue.priority.toLowerCase()} priority issue ${issue.ticket}`,
    message: issue.title,
    issue: issue._id,
  }, req.user._id);

  await sendFull(res, issue._id, 201);
}));

// ---------- Read ----------
router.get('/:id', ah(async (req, res) => {
  const exists = await Issue.exists({ _id: req.params.id });
  if (!exists) return res.status(404).json({ message: 'Issue not found' });
  await sendFull(res, req.params.id);
}));

// ---------- Edit details ----------
router.put('/:id', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const isAdmin = req.user.role === 'admin';
  const isOwner = String(issue.reporter) === String(req.user._id);
  if (!isAdmin && !(isOwner && issue.status === 'open')) {
    return res.status(403).json({ message: 'You can only edit your own issues before they are assigned' });
  }
  ['title', 'description', 'category', 'building', 'location', 'photo'].forEach((f) => {
    if (req.body[f] !== undefined) issue[f] = req.body[f];
  });
  if (isAdmin && req.body.priority && req.body.priority !== issue.priority && PRIORITIES.includes(req.body.priority)) {
    issue.history.push({ action: 'priority', from: issue.priority, to: req.body.priority, by: req.user._id });
    issue.priority = req.body.priority;
    issue.setDueDate();
  }
  issue.history.push({ action: 'edited', by: req.user._id });
  await issue.save();
  await sendFull(res, issue._id);
}));

// ---------- Delete ----------
router.delete('/:id', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const isOwner = String(issue.reporter) === String(req.user._id);
  if (req.user.role !== 'admin' && !(isOwner && issue.status === 'open')) {
    return res.status(403).json({ message: 'You can only delete your own issues before they are assigned' });
  }
  await issue.deleteOne();
  res.json({ message: 'Issue deleted' });
}));

// ---------- Assign (admin) ----------
router.post('/:id/assign', authorize('admin'), ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const tech = await User.findOne({ _id: req.body.assigneeId, role: { $in: ['technician', 'admin'] }, active: true });
  if (!tech) return res.status(400).json({ message: 'Choose an active technician' });
  if (['closed', 'rejected'].includes(issue.status)) return res.status(400).json({ message: 'Reopen the issue before assigning it' });

  const prev = issue.status;
  issue.assignee = tech._id;
  if (prev === 'open') issue.status = 'assigned';
  issue.history.push({ action: 'assigned', to: tech.name, note: req.body.note, by: req.user._id });
  await issue.save();

  await notify([tech._id], { title: `You’ve been assigned ${issue.ticket}`, message: issue.title, issue: issue._id }, req.user._id);
  await notify([issue.reporter], { title: `${issue.ticket} assigned to ${tech.name}`, message: 'A technician will look into it soon.', issue: issue._id }, req.user._id);
  await sendFull(res, issue._id);
}));

// ---------- Change status ----------
// technician (on their own tasks): assigned -> in_progress -> resolved
// admin: any transition, including rejected
router.post('/:id/status', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const { status, note, resolutionPhoto } = req.body;
  if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
  if (status === issue.status) return res.status(400).json({ message: `Issue is already ${label(status).toLowerCase()}` });

  const role = req.user.role;
  const isAssignee = issue.assignee && String(issue.assignee) === String(req.user._id);
  const techAllowed = { assigned: ['in_progress', 'resolved'], in_progress: ['resolved'] };

  if (role === 'technician') {
    if (!isAssignee) return res.status(403).json({ message: 'This issue isn’t assigned to you' });
    if (!(techAllowed[issue.status] || []).includes(status)) {
      return res.status(400).json({ message: `Can’t move from ${label(issue.status)} to ${label(status)}` });
    }
  } else if (role !== 'admin') {
    return res.status(403).json({ message: 'Only technicians and admins can change the status' });
  }
  if (status === 'rejected' && !note) return res.status(400).json({ message: 'Add a reason for rejecting the issue' });
  if (status === 'resolved' && !note) return res.status(400).json({ message: 'Describe what was fixed' });
  if (['assigned', 'in_progress'].includes(status) && !issue.assignee) {
    return res.status(400).json({ message: 'Assign a technician first' });
  }

  const from = issue.status;
  issue.status = status;
  if (status === 'resolved') {
    issue.resolvedAt = new Date();
    if (resolutionPhoto) issue.resolutionPhoto = resolutionPhoto;
  }
  if (status === 'closed') issue.closedAt = new Date();
  if (['open', 'assigned', 'in_progress'].includes(status)) {
    issue.resolvedAt = undefined;
    issue.closedAt = undefined;
  }
  issue.history.push({ action: 'status', from, to: status, note, by: req.user._id });
  await issue.save();

  const msg = status === 'resolved'
    ? 'Please check the fix and rate it, or reopen the issue if it isn’t fixed.'
    : note || '';
  await notify([issue.reporter, issue.assignee], { title: `${issue.ticket} is now ${label(status).toLowerCase()}`, message: msg, issue: issue._id }, req.user._id);
  await sendFull(res, issue._id);
}));

// ---------- Reporter confirms fix + rating ----------
router.post('/:id/feedback', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  if (String(issue.reporter) !== String(req.user._id)) return res.status(403).json({ message: 'Only the person who reported this can rate it' });
  if (issue.status !== 'resolved') return res.status(400).json({ message: 'You can rate an issue once it’s resolved' });
  const rating = Number(req.body.rating);
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ message: 'Choose a rating from 1 to 5' });

  issue.rating = rating;
  issue.feedback = req.body.feedback || '';
  issue.status = 'closed';
  issue.closedAt = new Date();
  issue.history.push({ action: 'feedback', from: 'resolved', to: 'closed', note: `${rating}/5${issue.feedback ? ` – ${issue.feedback}` : ''}`, by: req.user._id });
  await issue.save();
  await notify([issue.assignee, ...(await adminIds())], { title: `${issue.ticket} closed with a ${rating}★ rating`, message: issue.feedback, issue: issue._id }, req.user._id);
  await sendFull(res, issue._id);
}));

// ---------- Reopen ----------
router.post('/:id/reopen', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const isOwner = String(issue.reporter) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the reporter or an admin can reopen this' });
  if (!['resolved', 'closed', 'rejected'].includes(issue.status)) return res.status(400).json({ message: 'This issue is still open' });
  if (!req.body.note) return res.status(400).json({ message: 'Tell us why the issue isn’t fixed' });

  const from = issue.status;
  issue.status = issue.assignee ? 'assigned' : 'open';
  issue.resolvedAt = undefined;
  issue.closedAt = undefined;
  issue.rating = undefined;
  issue.createdAt = issue.createdAt || new Date();
  issue.dueAt = new Date(Date.now() + 48 * 3600 * 1000);
  issue.history.push({ action: 'reopened', from, to: issue.status, note: req.body.note, by: req.user._id });
  await issue.save();
  await notify([issue.assignee, ...(await adminIds())], { title: `${issue.ticket} was reopened`, message: req.body.note, issue: issue._id }, req.user._id);
  await sendFull(res, issue._id);
}));

// ---------- Comments ----------
router.post('/:id/comments', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Write a comment first' });
  issue.comments.push({ user: req.user._id, text });
  await issue.save();
  await notify([issue.reporter, issue.assignee], { title: `${req.user.name} commented on ${issue.ticket}`, message: text.slice(0, 140), issue: issue._id }, req.user._id);
  await sendFull(res, issue._id, 201);
}));

// ---------- Upvote ("Me too") ----------
router.post('/:id/upvote', ah(async (req, res) => {
  const issue = await loadIssue(req, res);
  if (!issue) return;
  const uid = String(req.user._id);
  const has = issue.upvotes.some((u) => String(u) === uid);
  if (has) issue.upvotes = issue.upvotes.filter((u) => String(u) !== uid);
  else issue.upvotes.push(req.user._id);
  await issue.save();
  res.json({ upvotes: issue.upvotes.length, upvoted: !has });
}));

module.exports = router;

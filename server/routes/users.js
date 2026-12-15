const router = require('express').Router();
const User = require('../models/User');
const Issue = require('../models/Issue');
const ah = require('../utils/asyncHandler');
const { authorize } = require('../middleware/auth');
const { ROLES, ACTIVE_STATUSES } = require('../utils/constants');

// Technician list (with workload) is needed by admins when assigning
router.get('/technicians', authorize('admin'), ah(async (req, res) => {
  const techs = await User.find({ role: 'technician', active: true }).sort({ name: 1 });
  const load = await Issue.aggregate([
    { $match: { assignee: { $in: techs.map((t) => t._id) }, status: { $in: ACTIVE_STATUSES } } },
    { $group: { _id: '$assignee', n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(load.map((l) => [String(l._id), l.n]));
  res.json(techs.map((t) => ({ ...t.toJSON(), activeTasks: map[String(t._id)] || 0 })));
}));

router.get('/', authorize('admin'), ah(async (req, res) => {
  const filter = {};
  if (ROLES.includes(req.query.role)) filter.role = req.query.role;
  if (req.query.q) {
    const rx = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { department: rx }];
  }
  const users = await User.find(filter).sort({ role: 1, name: 1 });
  const counts = await Issue.aggregate([{ $group: { _id: '$reporter', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(users.map((u) => ({ ...u.toJSON(), reported: map[String(u._id)] || 0 })));
}));

// Admin creates staff/technician/admin accounts
router.post('/', authorize('admin'), ah(async (req, res) => {
  const { name, email, password, role, department, specialization, phone } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email is already in use' });
  const user = await User.create({ name, email, password, role: ROLES.includes(role) ? role : 'technician', department, specialization, phone });
  res.status(201).json(user);
}));

router.put('/:id', authorize('admin'), ah(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (String(user._id) === String(req.user._id) && (req.body.role && req.body.role !== 'admin' || req.body.active === false)) {
    return res.status(400).json({ message: 'You can’t remove your own admin access' });
  }
  ['name', 'role', 'department', 'specialization', 'phone', 'active'].forEach((f) => {
    if (req.body[f] !== undefined) user[f] = req.body[f];
  });
  await user.save();
  res.json(user);
}));

module.exports = router;

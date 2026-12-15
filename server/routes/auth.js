const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const ah = require('../utils/asyncHandler');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

router.post('/register', ah(async (req, res) => {
  const { name, email, password, role, department, rollNo } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (await User.findOne({ email: email.toLowerCase() })) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }
  // Self-registration is only for students and staff. Admins create technicians.
  const safeRole = role === 'staff' ? 'staff' : 'student';
  const user = await User.create({ name, email, password, role: safeRole, department, rollNo });
  res.status(201).json({ token: sign(user._id), user });
}));

router.post('/login', ah(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password || ''))) {
    return res.status(401).json({ message: 'Email or password is incorrect' });
  }
  if (!user.active) return res.status(403).json({ message: 'Your account has been deactivated. Contact the admin.' });
  res.json({ token: sign(user._id), user });
}));

router.get('/me', protect, (req, res) => res.json(req.user));

router.put('/me', protect, ah(async (req, res) => {
  ['name', 'department', 'rollNo', 'phone'].forEach((f) => {
    if (req.body[f] !== undefined) req.user[f] = req.body[f];
  });
  await req.user.save();
  res.json(req.user);
}));

router.put('/password', protect, ah(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword || ''))) return res.status(400).json({ message: 'Current password is incorrect' });
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters' });
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated' });
}));

module.exports = router;

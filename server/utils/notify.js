const Notification = require('../models/Notification');
const User = require('../models/User');

// Send an in-app notification to a set of users (skips the person who acted)
async function notify(userIds, { title, message, issue }, actorId) {
  const ids = [...new Set(userIds.filter(Boolean).map(String))].filter((id) => id !== String(actorId || ''));
  if (!ids.length) return;
  await Notification.insertMany(ids.map((user) => ({ user, title, message, issue })));
}

async function adminIds() {
  const admins = await User.find({ role: 'admin', active: true }).select('_id');
  return admins.map((a) => a._id);
}

module.exports = { notify, adminIds };

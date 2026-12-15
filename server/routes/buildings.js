const router = require('express').Router();
const Building = require('../models/Building');
const Issue = require('../models/Issue');
const ah = require('../utils/asyncHandler');
const { authorize } = require('../middleware/auth');
const { ACTIVE_STATUSES } = require('../utils/constants');

router.get('/', ah(async (req, res) => {
  const buildings = await Building.find().sort({ name: 1 });
  const counts = await Issue.aggregate([
    { $group: { _id: '$building', total: { $sum: 1 }, active: { $sum: { $cond: [{ $in: ['$status', ACTIVE_STATUSES] }, 1, 0] } } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c]));
  res.json(buildings.map((b) => ({ ...b.toJSON(), totalIssues: map[String(b._id)]?.total || 0, activeIssues: map[String(b._id)]?.active || 0 })));
}));

router.post('/', authorize('admin'), ah(async (req, res) => {
  const { name, code, type, floors } = req.body;
  if (!name || !code) return res.status(400).json({ message: 'Name and code are required' });
  if (await Building.findOne({ name })) return res.status(409).json({ message: 'A building with this name already exists' });
  res.status(201).json(await Building.create({ name, code, type, floors }));
}));

router.put('/:id', authorize('admin'), ah(async (req, res) => {
  const b = await Building.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!b) return res.status(404).json({ message: 'Building not found' });
  res.json(b);
}));

router.delete('/:id', authorize('admin'), ah(async (req, res) => {
  if (await Issue.exists({ building: req.params.id })) {
    return res.status(400).json({ message: 'This building has issues linked to it and can’t be deleted' });
  }
  const b = await Building.findByIdAndDelete(req.params.id);
  if (!b) return res.status(404).json({ message: 'Building not found' });
  res.json({ message: 'Building deleted' });
}));

module.exports = router;

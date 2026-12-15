const mongoose = require('mongoose');

const buildingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    type: { type: String, enum: ['Academic', 'Hostel', 'Library', 'Admin', 'Facility', 'Sports', 'Other'], default: 'Academic' },
    floors: { type: Number, default: 1, min: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Building', buildingSchema);

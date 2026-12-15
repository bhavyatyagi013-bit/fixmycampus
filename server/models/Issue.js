const mongoose = require('mongoose');
const { CATEGORIES, PRIORITIES, STATUSES, ACTIVE_STATUSES, SLA_HOURS } = require('../utils/constants');

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

const historySchema = new mongoose.Schema(
  {
    action: { type: String, required: true }, // created, assigned, status, priority, reopened, feedback, edited
    from: String,
    to: String,
    note: String,
    by: { type: ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    ticketNo: { type: Number, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    category: { type: String, enum: CATEGORIES, required: true },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    status: { type: String, enum: STATUSES, default: 'open', index: true },
    building: { type: ObjectId, ref: 'Building', required: true },
    location: { type: String, default: '', trim: true }, // floor / room
    photo: { type: String, default: '' }, // compressed data URL
    resolutionPhoto: { type: String, default: '' },
    reporter: { type: ObjectId, ref: 'User', required: true, index: true },
    assignee: { type: ObjectId, ref: 'User', index: true },
    upvotes: [{ type: ObjectId, ref: 'User' }],
    comments: [commentSchema],
    history: [historySchema],
    dueAt: Date,
    resolvedAt: Date,
    closedAt: Date,
    rating: { type: Number, min: 1, max: 5 },
    feedback: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

issueSchema.virtual('ticket').get(function ticket() {
  return `FMC-${String(this.ticketNo || 0).padStart(4, '0')}`;
});

issueSchema.virtual('overdue').get(function overdue() {
  return ACTIVE_STATUSES.includes(this.status) && !!this.dueAt && this.dueAt < new Date();
});

issueSchema.methods.setDueDate = function setDueDate() {
  const base = this.createdAt || new Date();
  this.dueAt = new Date(base.getTime() + SLA_HOURS[this.priority] * 3600 * 1000);
};

issueSchema.index({ title: 'text', description: 'text', location: 'text' });

module.exports = mongoose.model('Issue', issueSchema);

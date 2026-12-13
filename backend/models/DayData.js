const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  id: { type: String, required: true },
  text: { type: String, required: true },
  completed: { type: Boolean, default: false },
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

const LinkSchema = new mongoose.Schema({
  id: { type: String, required: true },
  taskName: { type: String, required: true },
  title: { type: String, required: true },
  url: { type: String, required: true }
});

const DayDataSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  tasks: [TaskSchema],
  links: [LinkSchema],
  aiInsight: {
    summary: String,
    suggestedActions: [String],
    improvements: [String]
  }
});

// Compound index to ensure one record per user per date
DayDataSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DayData', DayDataSchema);

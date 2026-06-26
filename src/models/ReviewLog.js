const mongoose = require('mongoose');

const reviewLogSchema = new mongoose.Schema(
  {
    content: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubmittedContent',
      required: [true, 'Linked content reference is required'],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reviewing user reference is required'],
    },
    previousStatus: {
      type: String,
      required: [true, 'Previous status is required'],
    },
    newStatus: {
      type: String,
      required: [true, 'New status is required'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    reviewedAt: {
      type: Date,
      default: Date.now,
    },
  }
);

const ReviewLog = mongoose.model('ReviewLog', reviewLogSchema);
module.exports = ReviewLog;

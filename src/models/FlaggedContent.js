const mongoose = require('mongoose');

const flaggedContentSchema = new mongoose.Schema(
  {
    content: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubmittedContent',
      required: [true, 'Linked content reference is required'],
      unique: true,
    },
    moderationResult: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ModerationResult',
      required: [true, 'Moderation result reference is required'],
    },
    flagReason: {
      type: String,
      required: [true, 'Flag reason is required'],
    },
    resolved: {
      type: Boolean,
      default: false,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    flaggedAt: {
      type: Date,
      default: Date.now,
    },
  }
);

const FlaggedContent = mongoose.model('FlaggedContent', flaggedContentSchema);
module.exports = FlaggedContent;

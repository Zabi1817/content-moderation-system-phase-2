const mongoose = require('mongoose');

const moderationResultSchema = new mongoose.Schema(
  {
    content: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SubmittedContent',
      required: [true, 'Linked content reference is required'],
      unique: true,
    },
    prediction: {
      type: String,
      enum: ['Safe', 'Offensive', 'Toxic', 'Hate Speech', 'Spam'],
      required: [true, 'Prediction is required'],
    },
    confidence: {
      type: Number,
      required: [true, 'Confidence percentage is required'],
      min: [0, 'Confidence cannot be less than 0'],
      max: [100, 'Confidence cannot exceed 100'],
    },
    classProbabilities: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Class probabilities map is required'],
    },
    modelVersion: {
      type: String,
      default: 'linear_svm_v1',
    },
    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  }
);

const ModerationResult = mongoose.model('ModerationResult', moderationResultSchema);
module.exports = ModerationResult;

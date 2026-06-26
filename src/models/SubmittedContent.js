const mongoose = require('mongoose');

const submittedContentSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Text content is required'],
      trim: true,
      minlength: [1, 'Text content cannot be empty'],
      maxlength: [5000, 'Text content cannot exceed 5000 characters'],
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Submitting user reference is required'],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'flagged'],
      default: 'pending',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Pre-save hook to update updatedAt timestamp
submittedContentSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual populate for moderationResult
submittedContentSchema.virtual('moderationResult', {
  ref: 'ModerationResult',
  localField: '_id',
  foreignField: 'content',
  justOne: true,
});

const SubmittedContent = mongoose.model('SubmittedContent', submittedContentSchema);
module.exports = SubmittedContent;


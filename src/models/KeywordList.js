const mongoose = require('mongoose');

const keywordListSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ['hate', 'spam', 'abuse', 'offensive'],
      required: [true, 'Category is required'],
    },
    keywords: {
      type: [String],
      required: [true, 'Keywords array is required'],
      validate: {
        validator: function(v) {
          return Array.isArray(v) && v.every(kw => typeof kw === 'string' && kw === kw.toLowerCase());
        },
        message: 'All keywords must be lowercase strings'
      }
    },
    severityWeight: {
      type: Number,
      default: 10,
      min: [1, 'Severity weight cannot be less than 1'],
      max: [50, 'Severity weight cannot exceed 50'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }
);

const KeywordList = mongoose.model('KeywordList', keywordListSchema);
module.exports = KeywordList;

const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters long'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [emailRegex, 'Please fill a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
    },
    role: {
      type: String,
      enum: ['admin', 'moderator'],
      default: 'moderator',
    },
    numberOfViolations: {
      type: Number,
      default: 0,
    },
    lastViolation: {
      type: Date,
      default: null,
    },
    accountRiskScore: {
      type: Number,
      default: 0,
      min: [0, 'Account risk score cannot be less than 0'],
      max: [100, 'Account risk score cannot exceed 100'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false, // Schema dictates custom fields.
  }
);

// Hash the password pre-save if it is modified or new
userSchema.pre('save', async function () {
  const user = this;
  if (!user.isModified('password')) {
    return;
  }

  try {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(user.password, salt);
    user.password = hash;
  } catch (error) {
    throw error;
  }
});

// Compare password instance method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// toJSON transform to strip password field from serialized outputs
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

// Indexes for performance
userSchema.index({ accountRiskScore: 1 });
userSchema.index({ numberOfViolations: 1 });

const User = mongoose.model('User', userSchema);
module.exports = User;


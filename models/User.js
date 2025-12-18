const mongoose = require('mongoose');
// Removed bcrypt - passwords stored in plain text
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: [50, 'First name cannot exceed 50 characters']
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: [50, 'Last name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ]
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long']
    // Password is now stored in plain text and visible in database
  },
  location: {
    type: String,
    required: false,
    trim: true,
    maxlength: [100, 'Location cannot exceed 100 characters']
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
    set: function(value) {
      if (typeof value !== 'string') return value;
      // Keep only digits and a single leading plus
      const sanitized = value.replace(/[^\d+]/g, '');
      return sanitized.startsWith('++') ? sanitized.replace(/^\++/, '+') : sanitized;
    },
    match: [
      /^\+?[0-9]{7,15}$/,
      'Please enter a valid phone number'
    ]
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending'],
    default: 'pending'
  },
  userType: {
    type: String,
    enum: ['user', 'admin', 'moderator', 'guide'],
    default: 'user'
  },
  lastLogin: {
    type: Date,
    default: null
  },
  passwordChangedAt: {
    type: Date,
    default: Date.now
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  },
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  },
  language_preference: {
    type: [String],
    enum: ['hindi', 'english', 'tamil'],
    default: ['english'],
    validate: {
      validator: function(arr) {
        return arr && arr.length > 0;
      },
      message: 'At least one language preference is required'
    }
  },
  interests: {
    type: [String],
    enum: ['architecture', 'festivals', 'spiritual_circuits'],
    default: [],
    validate: {
      validator: function(arr) {
        return arr && arr.length >= 0;
      },
      message: 'Interests must be a valid array'
    }
  }
}, {
  timestamps: true, // This adds createdAt and updatedAt automatically
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Index for better query performance
userSchema.index({ status: 1 });
userSchema.index({ userType: 1 });

// Pre-save middleware to update passwordChangedAt when password is modified
// Password is now stored in plain text (no hashing)
userSchema.pre('save', function(next) {
  if (!this.isModified('password') || this.isNew) return next();
  
  this.passwordChangedAt = Date.now() - 1000;
  next();
});

// Instance method to check password (plain text comparison)
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  // Plain text comparison - NO HASHING
  return candidatePassword === userPassword;
};

// Instance method to check if password changed after token was issued (removed - no JWT)
// userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
//   if (this.passwordChangedAt) {
//     const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
//     return JWTTimestamp < changedTimestamp;
//   }
//   return false;
// };

// Instance method to create password reset token
userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  
  return resetToken;
};

// Instance method to update last login
userSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save({ validateBeforeSave: false });
};

module.exports = mongoose.model('User', userSchema);

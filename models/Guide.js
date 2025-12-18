const mongoose = require('mongoose');

const guideSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  // Personal Information
  fullName: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  dateOfBirth: {
    type: Date
  },
  professionalBio: {
    type: String,
    trim: true
  },
  
  // Identity Verification (KYC)
  aadharNumber: {
    type: String,
    trim: true
  },
  panNumber: {
    type: String,
    trim: true
  },
  aadharCard: {
    front: {
      type: String
    },
    back: {
      type: String
    }
  },
  additionalPhotoId: {
    type: String
  },
  
  // Location & Specialization
  primaryLocation: {
    state: {
      type: String,
      trim: true
    },
    city: {
      type: String,
      trim: true
    }
  },
  languagesSpoken: [{
    type: String
  }],
  specializations: [{
    type: String
  }],
  
  // Pricing
  pricing: {
    halfDayRate: {
      type: Number,
      default: 1500
    },
    fullDayRate: {
      type: Number,
      default: 2500
    },
    multiDayRate: {
      type: Number,
      default: 2000
    },
    groupRate: {
      type: Number,
      default: 4000
    }
  },
  
  // Guide Statistics
  totalTours: {
    type: Number,
    default: 0
  },
  experience: {
    type: Number,
    default: 0
  },
  averageRating: {
    type: Number,
    default: 0
  },
  totalReviews: {
    type: Number,
    default: 0
  },
  
  // Verification Status
  verificationStatus: {
    type: String,
    default: 'pending'
  },
  verificationDate: {
    type: Date,
    default: null
  },
  rejectionReason: {
    type: String,
    trim: true
  },
  
  // Bank Details for Payouts
  bankDetails: {
    bankName: {
      type: String,
      trim: true
    },
    accountNumber: {
      type: String,
      trim: true
    },
    ifscCode: {
      type: String,
      trim: true
    },
    upiId: {
      type: String,
      trim: true
    }
  },
  
  // Earnings Summary
  earnings: {
    totalEarnings: {
      type: Number,
      default: 0
    },
    thisMonthEarnings: {
      type: Number,
      default: 0
    },
    pendingPayment: {
      type: Number,
      default: 0
    },
    availableToWithdraw: {
      type: Number,
      default: 0
    }
  },
  
  // Status
  status: {
    type: String,
    default: 'pending_verification'
  },
  
  // Profile Images
  profileImage: {
    type: String,
    trim: true
  },
  coverImage: {
    type: String,
    trim: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full location
guideSchema.virtual('fullLocation').get(function() {
  return `${this.primaryLocation.city}, ${this.primaryLocation.state}`;
});

// Indexes for better query performance
guideSchema.index({ 'primaryLocation.state': 1, 'primaryLocation.city': 1 });
guideSchema.index({ languagesSpoken: 1 });
guideSchema.index({ specializations: 1 });
guideSchema.index({ verificationStatus: 1 });
guideSchema.index({ status: 1 });
guideSchema.index({ averageRating: -1 });
guideSchema.index({ 'pricing.halfDayRate': 1, 'pricing.fullDayRate': 1 });
guideSchema.index({ user_id: 1 });

// No validation middleware - all validations removed

// Instance method to update earnings
guideSchema.methods.updateEarnings = async function() {
  const Booking = require('./Booking');
  
  const earningsData = await Booking.aggregate([
    {
      $match: {
        guide_id: this._id,
        status: { $in: ['completed', 'paid'] }
      }
    },
    {
      $group: {
        _id: null,
        totalEarnings: { $sum: '$guideEarning' },
        thisMonthEarnings: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gte: ['$createdAt', new Date(new Date().getFullYear(), new Date().getMonth(), 1)] },
                  { $lt: ['$createdAt', new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)] }
                ]
              },
              '$guideEarning',
              0
            ]
          }
        },
        pendingPayment: {
          $sum: {
            $cond: [
              { $eq: ['$status', 'completed'] },
              '$guideEarning',
              0
            ]
          }
        }
      }
    }
  ]);
  
  if (earningsData.length > 0) {
    this.earnings.totalEarnings = earningsData[0].totalEarnings;
    this.earnings.thisMonthEarnings = earningsData[0].thisMonthEarnings;
    this.earnings.pendingPayment = earningsData[0].pendingPayment;
    this.earnings.availableToWithdraw = earningsData[0].totalEarnings - earningsData[0].pendingPayment;
  }
  
  await this.save();
};

module.exports = mongoose.model('Guide', guideSchema);

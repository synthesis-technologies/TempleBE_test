const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: [true, 'Booking ID is required'],
    unique: true,
    trim: true
  },
  client_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Client ID is required']
  },
  guide_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Guide',
    required: [true, 'Guide ID is required']
  },
  temple_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Temple',
    required: [true, 'Temple ID is required']
  },
  
  // Booking Details
  clientDetails: {
    name: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Client phone is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Client email is required'],
      lowercase: true,
      trim: true
    }
  },
  
  // Location Details
  location: {
    templeName: {
      type: String,
      required: [true, 'Temple name is required'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true
    }
  },
  
  // Booking Schedule
  bookingDate: {
    type: Date,
    required: [true, 'Booking date is required']
  },
  startTime: {
    type: String,
    required: [true, 'Start time is required'],
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
  },
  duration: {
    type: String,
    required: [true, 'Duration is required'],
    enum: ['half_day', 'full_day', '2_days', '3_days', 'multi_day'],
    default: 'full_day'
  },
  endDate: {
    type: Date,
    required: function() {
      return ['2_days', '3_days', 'multi_day'].includes(this.duration);
    }
  },
  
  // Pricing
  pricing: {
    baseAmount: {
      type: Number,
      required: [true, 'Base amount is required'],
      min: [0, 'Base amount cannot be negative']
    },
    commission: {
      type: Number,
      required: [true, 'Commission is required'],
      min: [0, 'Commission cannot be negative'],
      default: function() {
        return Math.round(this.baseAmount * 0.1); // 10% commission
      }
    },
    guideEarning: {
      type: Number,
      required: [true, 'Guide earning is required'],
      min: [0, 'Guide earning cannot be negative'],
      default: function() {
        return this.baseAmount - this.commission;
      }
    },
    totalAmount: {
      type: Number,
      required: [true, 'Total amount is required'],
      min: [0, 'Total amount cannot be negative'],
      default: function() {
        return this.baseAmount;
      }
    }
  },
  
  // Booking Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected', 'paid'],
    default: 'pending'
  },
  
  // Status History
  statusHistory: [{
    status: {
      type: String,
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reason: {
      type: String,
      trim: true
    }
  }],
  
  // Special Requirements
  specialRequirements: {
    type: String,
    trim: true,
    maxlength: [500, 'Special requirements cannot exceed 500 characters']
  },
  
  // Group Details
  groupSize: {
    type: Number,
    required: [true, 'Group size is required'],
    min: [1, 'Group size must be at least 1'],
    default: 1
  },
  
  // Communication
  messages: [{
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters']
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    isRead: {
      type: Boolean,
      default: false
    }
  }],
  
  // Payment Details
  payment: {
    method: {
      type: String,
      enum: ['online', 'cash', 'upi', 'card'],
      default: 'online'
    },
    transactionId: {
      type: String,
      trim: true
    },
    paidAt: {
      type: Date,
      default: null
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: [0, 'Refund amount cannot be negative']
    },
    refundReason: {
      type: String,
      trim: true
    }
  },
  
  // Review
  review: {
    rating: {
      type: Number,
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5']
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [1000, 'Review comment cannot exceed 1000 characters']
    },
    photos: [{
      url: {
        type: String,
        required: true
      },
      caption: {
        type: String,
        trim: true
      }
    }],
    reviewedAt: {
      type: Date,
      default: null
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for booking duration in hours
bookingSchema.virtual('durationInHours').get(function() {
  const durationMap = {
    'half_day': 4,
    'full_day': 8,
    '2_days': 16,
    '3_days': 24,
    'multi_day': 32
  };
  return durationMap[this.duration] || 8;
});

// Virtual for booking status display
bookingSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    'pending': 'PENDING',
    'confirmed': 'CONFIRMED',
    'in_progress': 'IN PROGRESS',
    'completed': 'COMPLETED',
    'cancelled': 'CANCELLED',
    'rejected': 'REJECTED',
    'paid': 'PAID'
  };
  return statusMap[this.status] || this.status.toUpperCase();
});

// Indexes for better query performance
bookingSchema.index({ bookingId: 1 });
bookingSchema.index({ client_id: 1 });
bookingSchema.index({ guide_id: 1 });
bookingSchema.index({ temple_id: 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ bookingDate: 1 });
bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ guide_id: 1, status: 1 });
bookingSchema.index({ client_id: 1, status: 1 });

// Pre-save middleware to generate booking ID
bookingSchema.pre('save', function(next) {
  if (this.isNew && !this.bookingId) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.bookingId = `GT${timestamp}${random}`;
  }
  
  // Add to status history
  if (this.isModified('status')) {
    this.statusHistory.push({
      status: this.status,
      changedAt: new Date(),
      changedBy: this.client_id, // This should be updated based on who changed it
      reason: this.isModified('status') ? 'Status updated' : undefined
    });
  }
  
  next();
});

// Pre-save middleware to calculate pricing
bookingSchema.pre('save', function(next) {
  if (this.isModified('pricing.baseAmount') || this.isModified('pricing.commission')) {
    this.pricing.guideEarning = this.pricing.baseAmount - this.pricing.commission;
    this.pricing.totalAmount = this.pricing.baseAmount;
  }
  next();
});

// Static method to get booking statistics
bookingSchema.statics.getBookingStats = async function(guideId, period = 'month') {
  const now = new Date();
  let startDate;
  
  switch (period) {
    case 'week':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  
  const stats = await this.aggregate([
    {
      $match: {
        guide_id: mongoose.Types.ObjectId(guideId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalBookings: { $sum: 1 },
        totalEarnings: { $sum: '$pricing.guideEarning' },
        averageRating: { $avg: '$review.rating' },
        completedBookings: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        }
      }
    }
  ]);
  
  return stats.length > 0 ? stats[0] : {
    totalBookings: 0,
    totalEarnings: 0,
    averageRating: 0,
    completedBookings: 0
  };
};

module.exports = mongoose.model('Booking', bookingSchema);

const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: [true, 'Transaction ID is required'],
    unique: true,
    trim: true
  },
  guide_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Guide',
    required: [true, 'Guide ID is required']
  },
  booking_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: [true, 'Booking ID is required']
  },
  
  // Transaction Details
  type: {
    type: String,
    enum: ['earning', 'withdrawal', 'refund', 'commission'],
    required: [true, 'Transaction type is required']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount cannot be negative']
  },
  currency: {
    type: String,
    default: 'INR',
    enum: ['INR', 'USD', 'EUR']
  },
  
  // Payment Details
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'upi', 'wallet', 'cash'],
    required: [true, 'Payment method is required']
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled'],
    default: 'pending'
  },
  
  // Bank Details (for withdrawals)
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
  
  // Transaction Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  
  // Dates
  processedAt: {
    type: Date,
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  nextPayoutDate: {
    type: Date,
    default: function() {
      // Default to next payout cycle (e.g., 15th of next month)
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 15);
      return nextMonth;
    }
  },
  
  // Commission Details
  commission: {
    rate: {
      type: Number,
      default: 0.1, // 10% commission
      min: [0, 'Commission rate cannot be negative'],
      max: [1, 'Commission rate cannot exceed 100%']
    },
    amount: {
      type: Number,
      default: 0,
      min: [0, 'Commission amount cannot be negative']
    }
  },
  
  // Description
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  
  // Reference Information
  reference: {
    type: String,
    trim: true
  },
  
  // Failure Details
  failureReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Failure reason cannot exceed 500 characters']
  },
  
  // Admin Notes
  adminNotes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Admin notes cannot exceed 1000 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for transaction display status
transactionSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    'pending': 'PENDING',
    'processing': 'PROCESSING',
    'completed': 'COMPLETED',
    'failed': 'FAILED',
    'cancelled': 'CANCELLED',
    'refunded': 'REFUNDED'
  };
  return statusMap[this.status] || this.status.toUpperCase();
});

// Virtual for payment status display
transactionSchema.virtual('paymentStatusDisplay').get(function() {
  const statusMap = {
    'pending': 'PENDING',
    'processing': 'PROCESSING',
    'completed': 'COMPLETED',
    'failed': 'FAILED',
    'cancelled': 'CANCELLED'
  };
  return statusMap[this.paymentStatus] || this.paymentStatus.toUpperCase();
});

// Indexes for better query performance
transactionSchema.index({ transactionId: 1 });
transactionSchema.index({ guide_id: 1 });
transactionSchema.index({ booking_id: 1 });
transactionSchema.index({ type: 1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ paymentStatus: 1 });
transactionSchema.index({ createdAt: -1 });
transactionSchema.index({ guide_id: 1, type: 1 });
transactionSchema.index({ guide_id: 1, status: 1 });

// Pre-save middleware to generate transaction ID
transactionSchema.pre('save', function(next) {
  if (this.isNew && !this.transactionId) {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.transactionId = `TXN${timestamp}${random}`;
  }
  
  // Calculate commission amount if not set
  if (this.isNew && this.type === 'earning' && !this.commission.amount) {
    this.commission.amount = Math.round(this.amount * this.commission.rate);
  }
  
  next();
});

// Pre-save middleware to update dates
transactionSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    if (this.status === 'processing' && !this.processedAt) {
      this.processedAt = new Date();
    }
    if (this.status === 'completed' && !this.completedAt) {
      this.completedAt = new Date();
    }
  }
  
  next();
});

// Static method to get guide earnings summary
transactionSchema.statics.getGuideEarningsSummary = async function(guideId, period = 'month') {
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
  
  const summary = await this.aggregate([
    {
      $match: {
        guide_id: mongoose.Types.ObjectId(guideId),
        type: 'earning',
        status: 'completed',
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalEarnings: { $sum: '$amount' },
        totalTransactions: { $sum: 1 },
        averageEarning: { $avg: '$amount' }
      }
    }
  ]);
  
  // Get pending payments
  const pendingPayments = await this.aggregate([
    {
      $match: {
        guide_id: mongoose.Types.ObjectId(guideId),
        type: 'earning',
        status: { $in: ['pending', 'processing'] }
      }
    },
    {
      $group: {
        _id: null,
        pendingAmount: { $sum: '$amount' }
      }
    }
  ]);
  
  // Get available to withdraw
  const availableToWithdraw = await this.aggregate([
    {
      $match: {
        guide_id: mongoose.Types.ObjectId(guideId),
        type: 'earning',
        status: 'completed',
        paymentStatus: 'completed'
      }
    },
    {
      $group: {
        _id: null,
        availableAmount: { $sum: '$amount' }
      }
    }
  ]);
  
  return {
    totalEarnings: summary.length > 0 ? summary[0].totalEarnings : 0,
    totalTransactions: summary.length > 0 ? summary[0].totalTransactions : 0,
    averageEarning: summary.length > 0 ? summary[0].averageEarning : 0,
    pendingPayment: pendingPayments.length > 0 ? pendingPayments[0].pendingAmount : 0,
    availableToWithdraw: availableToWithdraw.length > 0 ? availableToWithdraw[0].availableAmount : 0
  };
};

// Static method to get payment history
transactionSchema.statics.getPaymentHistory = async function(guideId, page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  
  const transactions = await this.find({ guide_id: guideId })
    .populate('booking_id', 'bookingId clientDetails location bookingDate duration')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  
  const total = await this.countDocuments({ guide_id: guideId });
  
  return {
    transactions,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalTransactions: total,
      hasNextPage: page < Math.ceil(total / limit),
      hasPrevPage: page > 1
    }
  };
};

// Instance method to process withdrawal
transactionSchema.methods.processWithdrawal = async function() {
  if (this.type !== 'withdrawal') {
    throw new Error('Only withdrawal transactions can be processed');
  }
  
  if (this.status !== 'pending') {
    throw new Error('Transaction is not in pending status');
  }
  
  this.status = 'processing';
  this.processedAt = new Date();
  
  // Here you would integrate with payment gateway
  // For now, we'll simulate processing
  setTimeout(async () => {
    try {
      // Simulate successful processing
      this.status = 'completed';
      this.completedAt = new Date();
      this.paymentStatus = 'completed';
      await this.save();
      
      // Update guide's earnings
      const Guide = require('./Guide');
      const guide = await Guide.findById(this.guide_id);
      if (guide) {
        await guide.updateEarnings();
      }
    } catch (error) {
      this.status = 'failed';
      this.failureReason = error.message;
      await this.save();
    }
  }, 5000); // Simulate 5 second processing time
  
  return this.save();
};

module.exports = mongoose.model('Transaction', transactionSchema);

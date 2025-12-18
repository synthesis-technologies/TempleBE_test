const express = require('express');
const Transaction = require('../models/Transaction');
const Guide = require('../models/Guide');
const Booking = require('../models/Booking');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Get guide earnings overview
// @route   GET /api/earnings/overview
// @access  Private
router.get('/overview', protect, async (req, res) => {
  try {
    const guide = await Guide.findOne({ user_id: req.user.id });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide profile not found'
      });
    }
    
    // Get earnings summary
    const earningsSummary = await Transaction.getGuideEarningsSummary(guide._id);
    
    // Get recent transactions
    const recentTransactions = await Transaction.find({
      guide_id: guide._id,
      type: 'earning'
    })
    .populate('booking_id', 'bookingId clientDetails location bookingDate duration')
    .sort({ createdAt: -1 })
    .limit(5);
    
    // Get booking statistics
    const bookingStats = await Booking.getBookingStats(guide._id);
    
    res.status(200).json({
      success: true,
      earnings: {
        totalEarnings: earningsSummary.totalEarnings,
        thisMonthEarnings: earningsSummary.thisMonthEarnings,
        pendingPayment: earningsSummary.pendingPayment,
        availableToWithdraw: earningsSummary.availableToWithdraw,
        totalBookings: bookingStats.totalBookings,
        averagePerBooking: bookingStats.totalBookings > 0 ? 
          Math.round(earningsSummary.totalEarnings / bookingStats.totalBookings) : 0,
        commissionRate: '10%',
        nextPayout: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 15)
      },
      recentTransactions
    });
  } catch (error) {
    console.error('Get earnings overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving earnings overview'
    });
  }
});

// @desc    Get payment history
// @route   GET /api/earnings/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  try {
    const guide = await Guide.findOne({ user_id: req.user.id });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide profile not found'
      });
    }
    
    const { page = 1, limit = 10, type, status, startDate, endDate } = req.query;
    
    // Build filter
    const filter = { guide_id: guide._id };
    
    if (type) {
      filter.type = type;
    }
    
    if (status) {
      filter.status = status;
    }
    
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.createdAt.$lte = new Date(endDate);
      }
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const transactions = await Transaction.find(filter)
      .populate('booking_id', 'bookingId clientDetails location bookingDate duration')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Transaction.countDocuments(filter);
    
    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrevPage: parseInt(page) > 1
      },
      transactions
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving payment history'
    });
  }
});

// @desc    Request withdrawal
// @route   POST /api/earnings/withdraw
// @access  Private
router.post('/withdraw', protect, async (req, res) => {
  try {
    const { amount, bankDetails } = req.body;
    
    const guide = await Guide.findOne({ user_id: req.user.id });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide profile not found'
      });
    }
    
    // No validation - allow any withdrawal amount
    
    // Create withdrawal transaction
    const transaction = await Transaction.create({
      guide_id: guide._id,
      type: 'withdrawal',
      amount,
      paymentMethod: 'bank_transfer',
      bankDetails,
      description: `Withdrawal request for ₹${amount}`,
      status: 'pending'
    });
    
    // Update guide's available balance
    guide.earnings.availableToWithdraw -= amount;
    await guide.save();
    
    res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted successfully',
      transaction: {
        id: transaction._id,
        transactionId: transaction.transactionId,
        amount: transaction.amount,
        status: transaction.status,
        createdAt: transaction.createdAt
      }
    });
  } catch (error) {
    console.error('Request withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing withdrawal request'
    });
  }
});

// @desc    Get withdrawal requests (Admin only)
// @route   GET /api/earnings/withdrawals
// @access  Private (Admin)
router.get('/withdrawals', protect, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    const { status, page = 1, limit = 10 } = req.query;
    
    const filter = { type: 'withdrawal' };
    if (status) {
      filter.status = status;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const withdrawals = await Transaction.find(filter)
      .populate('guide_id', 'fullName email phone bankDetails')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Transaction.countDocuments(filter);
    
    res.status(200).json({
      success: true,
      count: withdrawals.length,
      total,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrevPage: parseInt(page) > 1
      },
      withdrawals
    });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving withdrawal requests'
    });
  }
});

// @desc    Process withdrawal (Admin only)
// @route   PUT /api/earnings/withdrawals/:id/process
// @access  Private (Admin)
router.put('/withdrawals/:id/process', protect, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    const { status, adminNotes } = req.body;
    const transactionId = req.params.id;
    
    const transaction = await Transaction.findById(transactionId);
    
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      });
    }
    
    if (transaction.type !== 'withdrawal') {
      return res.status(400).json({
        success: false,
        message: 'Transaction is not a withdrawal'
      });
    }
    
    // Update transaction status
    transaction.status = status;
    if (adminNotes) {
      transaction.adminNotes = adminNotes;
    }
    
    await transaction.save();
    
    // If withdrawal is rejected, refund the amount to guide's available balance
    if (status === 'failed' || status === 'cancelled') {
      const guide = await Guide.findById(transaction.guide_id);
      if (guide) {
        guide.earnings.availableToWithdraw += transaction.amount;
        await guide.save();
      }
    }
    
    res.status(200).json({
      success: true,
      message: `Withdrawal ${status} successfully`,
      transaction: {
        id: transaction._id,
        transactionId: transaction.transactionId,
        status: transaction.status,
        adminNotes: transaction.adminNotes
      }
    });
  } catch (error) {
    console.error('Process withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing withdrawal'
    });
  }
});

// @desc    Get earnings analytics
// @route   GET /api/earnings/analytics
// @access  Private
router.get('/analytics', protect, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    
    const guide = await Guide.findOne({ user_id: req.user.id });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide profile not found'
      });
    }
    
    // Get earnings by period
    const earningsData = await Transaction.aggregate([
      {
        $match: {
          guide_id: guide._id,
          type: 'earning',
          status: 'completed'
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: period === 'day' ? { $dayOfMonth: '$createdAt' } : null
          },
          totalEarnings: { $sum: '$amount' },
          transactionCount: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
      }
    ]);
    
    // Get top earning bookings
    const topBookings = await Transaction.aggregate([
      {
        $match: {
          guide_id: guide._id,
          type: 'earning',
          status: 'completed'
        }
      },
      {
        $lookup: {
          from: 'bookings',
          localField: 'booking_id',
          foreignField: '_id',
          as: 'booking'
        }
      },
      {
        $unwind: '$booking'
      },
      {
        $group: {
          _id: '$booking.location.templeName',
          totalEarnings: { $sum: '$amount' },
          bookingCount: { $sum: 1 }
        }
      },
      {
        $sort: { totalEarnings: -1 }
      },
      {
        $limit: 5
      }
    ]);
    
    res.status(200).json({
      success: true,
      analytics: {
        earningsByPeriod: earningsData,
        topEarningLocations: topBookings,
        period
      }
    });
  } catch (error) {
    console.error('Get earnings analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving earnings analytics'
    });
  }
});

// @desc    Update bank details
// @route   PUT /api/earnings/bank-details
// @access  Private
router.put('/bank-details', protect, async (req, res) => {
  try {
    const { bankName, accountNumber, ifscCode, upiId } = req.body;
    
    const guide = await Guide.findOne({ user_id: req.user.id });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide profile not found'
      });
    }
    
    // Update bank details
    guide.bankDetails = {
      bankName,
      accountNumber,
      ifscCode,
      upiId
    };
    
    await guide.save();
    
    res.status(200).json({
      success: true,
      message: 'Bank details updated successfully',
      bankDetails: guide.bankDetails
    });
  } catch (error) {
    console.error('Update bank details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating bank details'
    });
  }
});

module.exports = router;

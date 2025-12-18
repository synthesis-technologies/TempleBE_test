const express = require('express');
const Booking = require('../models/Booking');
const Guide = require('../models/Guide');
const Availability = require('../models/Availability');
const Transaction = require('../models/Transaction');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const {
      guide_id,
      temple_id,
      location,
      bookingDate,
      startTime,
      duration,
      endDate,
      groupSize,
      specialRequirements
    } = req.body;
    
    // Check if guide exists (no validation on status)
    const guide = await Guide.findById(guide_id);
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide not found'
      });
    }
    
    // No validation - allow booking regardless of verification status
    
    // Calculate pricing
    const pricing = calculatePricing(guide.pricing, duration, groupSize);
    
    // Create booking
    const bookingData = {
      client_id: req.user.id,
      guide_id,
      temple_id,
      clientDetails: {
        name: req.user.firstName + ' ' + req.user.lastName,
        phone: req.user.phone,
        email: req.user.email
      },
      location,
      bookingDate: new Date(bookingDate),
      startTime,
      duration,
      endDate: endDate ? new Date(endDate) : null,
      groupSize: groupSize || 1,
      specialRequirements,
      pricing
    };
    
    const booking = await Booking.create(bookingData);
    
    // Create earning transaction
    await Transaction.create({
      guide_id,
      booking_id: booking._id,
      type: 'earning',
      amount: pricing.guideEarning,
      description: `Earning from booking ${booking.bookingId}`,
      commission: {
        rate: 0.1,
        amount: pricing.commission
      }
    });
    
    // Update guide's total tours
    await Guide.findByIdAndUpdate(guide_id, {
      $inc: { totalTours: 1 }
    });
    
    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      booking: {
        id: booking._id,
        bookingId: booking.bookingId,
        guide: {
          id: guide._id,
          fullName: guide.fullName,
          email: guide.email,
          phone: guide.phone
        },
        location: booking.location,
        bookingDate: booking.bookingDate,
        startTime: booking.startTime,
        duration: booking.duration,
        groupSize: booking.groupSize,
        pricing: booking.pricing,
        status: booking.status
      }
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating booking'
    });
  }
});

// @desc    Get all bookings for current user
// @route   GET /api/bookings
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const {
      status,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    const filter = { client_id: req.user.id };
    if (status) {
      filter.status = status;
    }
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const bookings = await Booking.find(filter)
      .populate('guide_id', 'fullName email phone averageRating')
      .populate('temple_id', 'name city state')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Booking.countDocuments(filter);
    
    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrevPage: parseInt(page) > 1
      },
      bookings
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving bookings'
    });
  }
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('guide_id', 'fullName email phone averageRating professionalBio')
      .populate('temple_id', 'name city state address timings')
      .populate('client_id', 'firstName lastName email phone');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user has access to this booking
    if (booking.client_id._id.toString() !== req.user.id && 
        booking.guide_id.user_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    res.status(200).json({
      success: true,
      booking
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving booking'
    });
  }
});

// @desc    Update booking status (Guide only)
// @route   PUT /api/bookings/:id/status
// @access  Private
router.put('/:id/status', protect, async (req, res) => {
  try {
    const { status, reason } = req.body;
    const bookingId = req.params.id;
    
    const booking = await Booking.findById(bookingId)
      .populate('guide_id', 'user_id');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user is the guide for this booking
    if (booking.guide_id.user_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // No validation - allow any status transition
    
    // Update booking status
    booking.status = status;
    booking.statusHistory.push({
      status,
      changedAt: new Date(),
      changedBy: req.user.id,
      reason
    });
    
    await booking.save();
    
    // If booking is completed, update guide earnings
    if (status === 'completed') {
      const guide = await Guide.findById(booking.guide_id._id);
      await guide.updateEarnings();
    }
    
    res.status(200).json({
      success: true,
      message: `Booking ${status} successfully`,
      booking: {
        id: booking._id,
        bookingId: booking.bookingId,
        status: booking.status,
        statusHistory: booking.statusHistory
      }
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating booking status'
    });
  }
});

// @desc    Get guide's bookings
// @route   GET /api/bookings/guide/me
// @access  Private
router.get('/guide/me', protect, async (req, res) => {
  try {
    const guide = await Guide.findOne({ user_id: req.user.id });
    
    if (!guide) {
      return res.status(404).json({
        success: false,
        message: 'Guide profile not found'
      });
    }
    
    const {
      status,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    const filter = { guide_id: guide._id };
    if (status) {
      filter.status = status;
    }
    
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const bookings = await Booking.find(filter)
      .populate('client_id', 'firstName lastName email phone')
      .populate('temple_id', 'name city state')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Booking.countDocuments(filter);
    
    res.status(200).json({
      success: true,
      count: bookings.length,
      total,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        hasNextPage: parseInt(page) < Math.ceil(total / parseInt(limit)),
        hasPrevPage: parseInt(page) > 1
      },
      bookings
    });
  } catch (error) {
    console.error('Get guide bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving guide bookings'
    });
  }
});

// @desc    Add message to booking
// @route   POST /api/bookings/:id/messages
// @access  Private
router.post('/:id/messages', protect, async (req, res) => {
  try {
    const { message } = req.body;
    const bookingId = req.params.id;
    
    const booking = await Booking.findById(bookingId)
      .populate('guide_id', 'user_id');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user has access to this booking
    if (booking.client_id.toString() !== req.user.id && 
        booking.guide_id.user_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // Add message
    booking.messages.push({
      sender: req.user.id,
      message,
      timestamp: new Date(),
      isRead: false
    });
    
    await booking.save();
    
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      messageData: {
        sender: req.user.id,
        message,
        timestamp: new Date(),
        isRead: false
      }
    });
  } catch (error) {
    console.error('Add booking message error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending message'
    });
  }
});

// @desc    Get booking messages
// @route   GET /api/bookings/:id/messages
// @access  Private
router.get('/:id/messages', protect, async (req, res) => {
  try {
    const bookingId = req.params.id;
    
    const booking = await Booking.findById(bookingId)
      .populate('guide_id', 'user_id')
      .populate('messages.sender', 'firstName lastName');
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user has access to this booking
    if (booking.client_id.toString() !== req.user.id && 
        booking.guide_id.user_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    res.status(200).json({
      success: true,
      messages: booking.messages
    });
  } catch (error) {
    console.error('Get booking messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving messages'
    });
  }
});

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    const bookingId = req.params.id;
    
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    
    // Check if user can cancel this booking
    if (booking.client_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }
    
    // No validation - allow cancellation from any status
    
    // Update booking status
    booking.status = 'cancelled';
    booking.statusHistory.push({
      status: 'cancelled',
      changedAt: new Date(),
      changedBy: req.user.id,
      reason
    });
    
    await booking.save();
    
    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      booking: {
        id: booking._id,
        bookingId: booking.bookingId,
        status: booking.status
      }
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Error cancelling booking'
    });
  }
});

// Helper function to calculate pricing
function calculatePricing(guidePricing, duration, groupSize) {
  let baseAmount;
  
  switch (duration) {
    case 'half_day':
      baseAmount = guidePricing.halfDayRate;
      break;
    case 'full_day':
      baseAmount = guidePricing.fullDayRate;
      break;
    case '2_days':
      baseAmount = guidePricing.multiDayRate * 2;
      break;
    case '3_days':
      baseAmount = guidePricing.multiDayRate * 3;
      break;
    case 'multi_day':
      baseAmount = guidePricing.multiDayRate * 4; // Default to 4 days
      break;
    default:
      baseAmount = guidePricing.fullDayRate;
  }
  
  // Apply group discount if applicable
  if (groupSize >= 5) {
    baseAmount = guidePricing.groupRate;
  }
  
  const commission = Math.round(baseAmount * 0.1); // 10% commission
  const guideEarning = baseAmount - commission;
  
  return {
    baseAmount,
    commission,
    guideEarning,
    totalAmount: baseAmount
  };
}

module.exports = router;

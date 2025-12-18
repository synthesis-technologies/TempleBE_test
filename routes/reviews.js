const express = require('express');
const Review = require('../models/Review');
const Temple = require('../models/Temple');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Create new review
// @route   POST /api/reviews
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    // Check if temple exists
    const temple = await Temple.findById(req.body.temple_id);
    if (!temple) {
      return res.status(404).json({
        success: false,
        message: 'Temple not found'
      });
    }

    // Check if user already reviewed this temple
    const existingReview = await Review.findOne({
      user_id: req.user.id,
      temple_id: req.body.temple_id
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this temple'
      });
    }

    const reviewData = {
      ...req.body,
      user_id: req.user.id
    };

    const review = await Review.create(reviewData);

    // Populate user and temple data for response
    await review.populate('user_id', 'firstName lastName');
    await review.populate('temple_id', 'name');

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: review
    });
  } catch (error) {
    console.error('Review creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating review'
    });
  }
});

// @desc    Get all reviews with pagination and filtering
// @route   GET /api/reviews
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { status: 'active' };
    
    if (req.query.temple_id) {
      filter.temple_id = req.query.temple_id;
    }
    
    if (req.query.user_id) {
      filter.user_id = req.query.user_id;
    }
    
    if (req.query.rating) {
      filter.rating = parseInt(req.query.rating);
    }

    // Build sort object
    const sortBy = req.query.sort_by || 'created_at';
    const sortOrder = req.query.sort_order === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };

    const reviews = await Review.find(filter)
      .select('-__v')
      .populate('user_id', 'firstName lastName')
      .populate('temple_id', 'name')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Review.countDocuments(filter);

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: reviews
    });
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews'
    });
  }
});

// @desc    Get single review by ID
// @route   GET /api/reviews/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .select('-__v')
      .populate('user_id', 'firstName lastName')
      .populate('temple_id', 'name');

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    res.status(200).json({
      success: true,
      data: review
    });
  } catch (error) {
    console.error('Get review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching review'
    });
  }
});

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user is the author of the review
    if (review.user_id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this review'
      });
    }

    const updatedReview = await Review.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: false
      }
    ).populate('user_id', 'firstName lastName')
     .populate('temple_id', 'name');

    res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      data: updatedReview
    });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating review'
    });
  }
});

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user is the author of the review or admin
    if (review.user_id.toString() !== req.user.id && req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this review'
      });
    }

    await Review.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting review'
    });
  }
});

// @desc    Get reviews by temple ID
// @route   GET /api/reviews/temple/:templeId
// @access  Public
router.get('/temple/:templeId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Check if temple exists
    const temple = await Temple.findById(req.params.templeId);
    if (!temple) {
      return res.status(404).json({
        success: false,
        message: 'Temple not found'
      });
    }

    // Build filter object
    const filter = {
      temple_id: req.params.templeId,
      status: 'active'
    };
    
    if (req.query.rating) {
      filter.rating = parseInt(req.query.rating);
    }

    // Build sort object
    const sortBy = req.query.sort_by || 'created_at';
    const sortOrder = req.query.sort_order === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortOrder };

    const reviews = await Review.find(filter)
      .select('-__v')
      .populate('user_id', 'firstName lastName')
      .sort(sort)
      .skip(skip)
      .limit(limit);

    const total = await Review.countDocuments(filter);

    // Get rating statistics
    const ratingStats = await Review.aggregate([
      {
        $match: { temple_id: temple._id, status: 'active' }
      },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      temple: {
        id: temple._id,
        name: temple.name,
        average_rating: temple.average_rating,
        total_reviews: temple.total_reviews
      },
      ratingStats,
      data: reviews
    });
  } catch (error) {
    console.error('Get reviews by temple error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews for temple'
    });
  }
});

// @desc    Get reviews by user ID
// @route   GET /api/reviews/user/:userId
// @access  Public
router.get('/user/:userId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = {
      user_id: req.params.userId,
      status: 'active'
    };

    const reviews = await Review.find(filter)
      .select('-__v')
      .populate('user_id', 'firstName lastName')
      .populate('temple_id', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Review.countDocuments(filter);

    res.status(200).json({
      success: true,
      count: reviews.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: reviews
    });
  } catch (error) {
    console.error('Get reviews by user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching reviews by user'
    });
  }
});

// @desc    Get user's review for specific temple
// @route   GET /api/reviews/temple/:templeId/user/:userId
// @access  Public
router.get('/temple/:templeId/user/:userId', async (req, res) => {
  try {
    const { templeId, userId } = req.params;

    // Validate IDs
    if (!templeId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid temple ID'
      });
    }

    if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const review = await Review.findOne({
      temple_id: templeId,
      user_id: userId,
      status: 'active'
    })
      .select('-__v')
      .populate('user_id', 'firstName lastName')
      .populate('temple_id', 'name');

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    res.status(200).json({
      success: true,
      data: review
    });
  } catch (error) {
    console.error('Get user review for temple error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user review for temple'
    });
  }
});

// @desc    Report review
// @route   POST /api/reviews/:id/report
// @access  Private
router.post('/:id/report', protect, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user already reported this review
    if (review.reported_by && review.reported_by.includes(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You have already reported this review'
      });
    }

    // Update review status to reported
    review.status = 'reported';
    if (!review.reported_by) {
      review.reported_by = [];
    }
    review.reported_by.push(req.user.id);

    await review.save();

    res.status(200).json({
      success: true,
      message: 'Review reported successfully'
    });
  } catch (error) {
    console.error('Report review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error reporting review'
    });
  }
});

module.exports = router;

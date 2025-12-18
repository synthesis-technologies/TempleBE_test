const express = require('express');
const Temple = require('../models/Temple');
const Review = require('../models/Review');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Create new temple
// @route   POST /api/temples
// @access  Private (All authenticated users)
router.post('/', protect, async (req, res) => {
  try {
    const templeData = {
      ...req.body,
      created_by: req.user.id
    };

    const temple = await Temple.create(templeData);

    res.status(201).json({
      success: true,
      message: 'Temple created successfully',
      data: temple
    });
  } catch (error) {
    console.error('Temple creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating temple'
    });
  }
});

// @desc    Get all temples with pagination and filtering
// @route   GET /api/temples
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { status: 'active' };
    
    if (req.query.city) {
      filter.city = new RegExp(req.query.city, 'i');
    }
    
    if (req.query.state) {
      filter.state = new RegExp(req.query.state, 'i');
    }

    const temples = await Temple.find(filter)
      .select('-__v')
      .populate('created_by', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Temple.countDocuments(filter);

    res.status(200).json({
      success: true,
      count: temples.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: temples
    });
  } catch (error) {
    console.error('Get temples error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching temples'
    });
  }
});

// @desc    Search temples
// @route   POST /api/temples/search
// @access  Public
router.post('/search', async (req, res) => {
  try {
    const { query, city, state, radius, coordinates, page = 1, limit = 10 } = req.body;
    const skip = (page - 1) * limit;

    // Build search filter
    const filter = { status: 'active' };

    // Text search - using regex instead of $text for better compatibility
    if (query) {
      filter.$or = [
        { name: new RegExp(query, 'i') },
        { description: new RegExp(query, 'i') },
        { city: new RegExp(query, 'i') },
        { state: new RegExp(query, 'i') }
      ];
    }

    // Location filters
    if (city) {
      filter.city = new RegExp(city, 'i');
    }

    if (state) {
      filter.state = new RegExp(state, 'i');
    }

    let temples;
    const total = await Temple.countDocuments(filter);

    // Handle geo search separately if coordinates are provided
    if (coordinates && radius && coordinates.latitude && coordinates.longitude) {
      const geoFilter = {
        ...filter,
        coordinates: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [coordinates.longitude, coordinates.latitude]
            },
            $maxDistance: radius * 1000 // Convert km to meters
          }
        }
      };
      
      temples = await Temple.find(geoFilter)
        .select('-__v')
        .populate('created_by', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
    } else {
      temples = await Temple.find(filter)
        .select('-__v')
        .populate('created_by', 'firstName lastName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
    }

    res.status(200).json({
      success: true,
      count: temples.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: temples
    });
  } catch (error) {
    console.error('Search temples error:', error);
    res.status(500).json({
      success: false,
      message: 'Error searching temples'
    });
  }
});

// @desc    Get single temple by ID
// @route   GET /api/temples/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const temple = await Temple.findById(req.params.id)
      .select('-__v')
      .populate('created_by', 'firstName lastName');

    if (!temple) {
      return res.status(404).json({
        success: false,
        message: 'Temple not found'
      });
    }

    // Get recent reviews for this temple
    const recentReviews = await Review.find({
      temple_id: req.params.id,
      status: 'active'
    })
      .populate('user_id', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-__v');

    res.status(200).json({
      success: true,
      data: {
        temple,
        recentReviews
      }
    });
  } catch (error) {
    console.error('Get temple error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching temple details'
    });
  }
});

// @desc    Update temple
// @route   PUT /api/temples/:id
// @access  Private (Creator/Admin/Moderator)
router.put('/:id', protect, async (req, res) => {
  try {
    const temple = await Temple.findById(req.params.id);

    if (!temple) {
      return res.status(404).json({
        success: false,
        message: 'Temple not found'
      });
    }

    // Check if user is the creator or admin
    if (temple.created_by.toString() !== req.user.id && req.user.userType !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this temple'
      });
    }

    const updatedTemple = await Temple.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: false
      }
    ).populate('created_by', 'firstName lastName');

    res.status(200).json({
      success: true,
      message: 'Temple updated successfully',
      data: updatedTemple
    });
  } catch (error) {
    console.error('Update temple error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating temple'
    });
  }
});

// @desc    Delete temple
// @route   DELETE /api/temples/:id
// @access  Private (Admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const temple = await Temple.findById(req.params.id);

    if (!temple) {
      return res.status(404).json({
        success: false,
        message: 'Temple not found'
      });
    }

    await Temple.findByIdAndDelete(req.params.id);

    // Delete all reviews for this temple
    await Review.deleteMany({ temple_id: req.params.id });

    res.status(200).json({
      success: true,
      message: 'Temple deleted successfully'
    });
  } catch (error) {
    console.error('Delete temple error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting temple'
    });
  }
});

// @desc    Get temples by user
// @route   GET /api/temples/user/:userId
// @access  Public
router.get('/user/:userId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const temples = await Temple.find({ created_by: req.params.userId })
      .select('-__v')
      .populate('created_by', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Temple.countDocuments({ created_by: req.params.userId });

    res.status(200).json({
      success: true,
      count: temples.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      data: temples
    });
  } catch (error) {
    console.error('Get temples by user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching temples by user'
    });
  }
});

// @desc    Get temples near location
// @route   POST /api/temples/nearby
// @access  Public
router.post('/nearby', async (req, res) => {
  try {
    const { latitude, longitude, radius = 10, limit = 20 } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const temples = await Temple.find({
      status: 'active',
      coordinates: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude]
          },
          $maxDistance: radius * 1000 // Convert km to meters
        }
      }
    })
      .select('-__v')
      .populate('created_by', 'firstName lastName')
      .limit(limit);

    res.status(200).json({
      success: true,
      count: temples.length,
      data: temples
    });
  } catch (error) {
    console.error('Get nearby temples error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching nearby temples'
    });
  }
});

module.exports = router;

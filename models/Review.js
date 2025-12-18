const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  temple_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Temple',
    required: [true, 'Temple ID is required']
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  comment: {
    type: String,
    trim: true,
    maxlength: [1000, 'Comment cannot exceed 1000 characters']
  },
  photos: [{
    url: {
      type: String,
      required: true,
      trim: true
    },
    caption: {
      type: String,
      trim: true,
      maxlength: [200, 'Photo caption cannot exceed 200 characters']
    }
  }],
  visit_date: {
    type: Date,
    required: [true, 'Visit date is required']
  },
  status: {
    type: String,
    enum: ['active', 'hidden', 'reported'],
    default: 'active'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound index to ensure one review per user per temple
reviewSchema.index({ user_id: 1, temple_id: 1 }, { unique: true });

// Indexes for better query performance
reviewSchema.index({ temple_id: 1, status: 1 });
reviewSchema.index({ user_id: 1 });
reviewSchema.index({ rating: 1 });
reviewSchema.index({ created_at: -1 });

// Pre-save middleware to validate visit date
reviewSchema.pre('save', function(next) {
  // Visit date cannot be in the future
  if (this.visit_date > new Date()) {
    return next(new Error('Visit date cannot be in the future'));
  }
  
  // Visit date cannot be more than 2 years old
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  
  if (this.visit_date < twoYearsAgo) {
    return next(new Error('Visit date cannot be more than 2 years old'));
  }
  
  next();
});

// Static method to get average rating for a temple
reviewSchema.statics.getAverageRating = async function(templeId) {
  const stats = await this.aggregate([
    {
      $match: { temple_id: mongoose.Types.ObjectId(templeId), status: 'active' }
    },
    {
      $group: {
        _id: '$temple_id',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 }
      }
    }
  ]);

  if (stats.length > 0) {
    await this.model('Temple').findByIdAndUpdate(templeId, {
      average_rating: Math.round(stats[0].averageRating * 10) / 10,
      total_reviews: stats[0].totalReviews
    });
  } else {
    await this.model('Temple').findByIdAndUpdate(templeId, {
      average_rating: 0,
      total_reviews: 0
    });
  }
};

// Post-save middleware to update temple rating
reviewSchema.post('save', function() {
  this.constructor.getAverageRating(this.temple_id);
});

// Post-remove middleware to update temple rating
reviewSchema.post('remove', function() {
  this.constructor.getAverageRating(this.temple_id);
});

module.exports = mongoose.model('Review', reviewSchema);

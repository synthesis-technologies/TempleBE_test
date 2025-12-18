const mongoose = require('mongoose');

const templeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Temple name is required'],
    trim: true,
    maxlength: [200, 'Temple name cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Temple description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true,
    maxlength: [500, 'Address cannot exceed 500 characters']
  },
  city: {
    type: String,
    required: [true, 'City is required'],
    trim: true,
    maxlength: [100, 'City name cannot exceed 100 characters']
  },
  state: {
    type: String,
    required: [true, 'State is required'],
    trim: true,
    maxlength: [100, 'State name cannot exceed 100 characters']
  },
  pincode: {
    type: String,
    required: [true, 'Pincode is required'],
    trim: true,
    match: [/^[0-9]{6}$/, 'Please enter a valid 6-digit pincode']
  },
  coordinates: {
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90']
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180']
    }
  },
  timings: {
    morning: {
      open: {
        type: String,
        required: [true, 'Morning opening time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
      },
      close: {
        type: String,
        required: [true, 'Morning closing time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
      }
    },
    evening: {
      open: {
        type: String,
        required: [true, 'Evening opening time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
      },
      close: {
        type: String,
        required: [true, 'Evening closing time is required'],
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
      }
    }
  },
  rituals: [{
    type: String,
    trim: true,
    maxlength: [100, 'Ritual name cannot exceed 100 characters']
  }],
  facilities: [{
    type: String,
    trim: true,
    maxlength: [100, 'Facility name cannot exceed 100 characters']
  }],
  media: {
    images: [{
      url: {
        type: String,
        required: true,
        trim: true
      },
      caption: {
        type: String,
        trim: true,
        maxlength: [200, 'Image caption cannot exceed 200 characters']
      },
      is_primary: {
        type: Boolean,
        default: false
      }
    }],
    videos: [{
      url: {
        type: String,
        required: true,
        trim: true
      },
      caption: {
        type: String,
        trim: true,
        maxlength: [200, 'Video caption cannot exceed 200 characters']
      }
    }]
  },
  contact_info: {
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9]{7,15}$/, 'Please enter a valid phone number']
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please enter a valid email address'
      ]
    },
    website: {
      type: String,
      trim: true,
      match: [/^https?:\/\/.+/, 'Please enter a valid website URL']
    }
  },
  entry_fee: {
    type: Number,
    default: 0,
    min: [0, 'Entry fee cannot be negative']
  },
  photography_allowed: {
    type: Boolean,
    default: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'under_maintenance'],
    default: 'active'
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  average_rating: {
    type: Number,
    default: 0,
    min: [0, 'Rating cannot be negative'],
    max: [5, 'Rating cannot exceed 5']
  },
  total_reviews: {
    type: Number,
    default: 0,
    min: [0, 'Total reviews cannot be negative']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full address
templeSchema.virtual('full_address').get(function() {
  return `${this.address}, ${this.city}, ${this.state} - ${this.pincode}`;
});

// Indexes for better query performance
templeSchema.index({ name: 'text', description: 'text', city: 'text', state: 'text' });
templeSchema.index({ city: 1, state: 1 });
templeSchema.index({ coordinates: '2dsphere' });
templeSchema.index({ status: 1 });
templeSchema.index({ created_by: 1 });

// Pre-save middleware to validate timings
templeSchema.pre('save', function(next) {
  // Validate that opening time is before closing time
  const morningOpen = this.timings.morning.open;
  const morningClose = this.timings.morning.close;
  const eveningOpen = this.timings.evening.open;
  const eveningClose = this.timings.evening.close;

  if (morningOpen >= morningClose) {
    return next(new Error('Morning opening time must be before closing time'));
  }
  if (eveningOpen >= eveningClose) {
    return next(new Error('Evening opening time must be before closing time'));
  }

  next();
});

module.exports = mongoose.model('Temple', templeSchema);

const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  guide_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Guide',
    required: [true, 'Guide ID is required']
  },
  
  // Weekly Availability
  weeklyAvailability: {
    monday: {
      available: {
        type: Boolean,
        default: true
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    },
    tuesday: {
      available: {
        type: Boolean,
        default: true
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    },
    wednesday: {
      available: {
        type: Boolean,
        default: true
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    },
    thursday: {
      available: {
        type: Boolean,
        default: true
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    },
    friday: {
      available: {
        type: Boolean,
        default: true
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    },
    saturday: {
      available: {
        type: Boolean,
        default: true
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    },
    sunday: {
      available: {
        type: Boolean,
        default: false
      },
      startTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '09:00'
      },
      endTime: {
        type: String,
        match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format'],
        default: '18:00'
      }
    }
  },
  
  // Blocked Dates
  blockedDates: [{
    date: {
      type: Date,
      required: [true, 'Blocked date is required']
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [200, 'Reason cannot exceed 200 characters']
    },
    isRecurring: {
      type: Boolean,
      default: false
    },
    recurringType: {
      type: String,
      enum: ['weekly', 'monthly', 'yearly'],
      required: function() {
        return this.isRecurring;
      }
    }
  }],
  
  // Time Slots
  timeSlots: [{
    date: {
      type: Date,
      required: [true, 'Date is required']
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter time in HH:MM format']
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null
    }
  }],
  
  // Availability Settings
  settings: {
    advanceBookingDays: {
      type: Number,
      default: 30,
      min: [1, 'Advance booking days must be at least 1'],
      max: [365, 'Advance booking days cannot exceed 365']
    },
    minimumBookingHours: {
      type: Number,
      default: 24,
      min: [1, 'Minimum booking hours must be at least 1'],
      max: [168, 'Minimum booking hours cannot exceed 168 (1 week)']
    },
    maximumBookingsPerDay: {
      type: Number,
      default: 3,
      min: [1, 'Maximum bookings per day must be at least 1'],
      max: [10, 'Maximum bookings per day cannot exceed 10']
    },
    autoAcceptBookings: {
      type: Boolean,
      default: false
    }
  },
  
  // Status
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for available days
availabilitySchema.virtual('availableDays').get(function() {
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  return days.filter(day => this.weeklyAvailability[day].available);
});

// Indexes for better query performance
availabilitySchema.index({ guide_id: 1 });
availabilitySchema.index({ 'blockedDates.date': 1 });
availabilitySchema.index({ 'timeSlots.date': 1 });
availabilitySchema.index({ status: 1 });

// Pre-save middleware to validate time slots
availabilitySchema.pre('save', function(next) {
  // Validate that start time is before end time for each day
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  
  for (const day of days) {
    const dayAvailability = this.weeklyAvailability[day];
    if (dayAvailability.available && dayAvailability.startTime >= dayAvailability.endTime) {
      return next(new Error(`${day} start time must be before end time`));
    }
  }
  
  // Validate time slots
  for (const slot of this.timeSlots) {
    if (slot.startTime >= slot.endTime) {
      return next(new Error('Time slot start time must be before end time'));
    }
  }
  
  next();
});

// Instance method to check if guide is available on a specific date and time
availabilitySchema.methods.isAvailable = function(date, startTime, endTime) {
  const dayOfWeek = date.toLocaleDateString('en-US', { weekday: 'lowercase' });
  const dayAvailability = this.weeklyAvailability[dayOfWeek];
  
  // Check if the day is available in weekly schedule
  if (!dayAvailability.available) {
    return false;
  }
  
  // Check if the date is blocked
  const isBlocked = this.blockedDates.some(blockedDate => {
    const blockedDateOnly = new Date(blockedDate.date.toDateString());
    const requestedDateOnly = new Date(date.toDateString());
    return blockedDateOnly.getTime() === requestedDateOnly.getTime();
  });
  
  if (isBlocked) {
    return false;
  }
  
  // Check if time falls within available hours
  if (startTime < dayAvailability.startTime || endTime > dayAvailability.endTime) {
    return false;
  }
  
  // Check if there are any conflicting time slots
  const conflictingSlot = this.timeSlots.find(slot => {
    const slotDate = new Date(slot.date.toDateString());
    const requestedDate = new Date(date.toDateString());
    
    return slotDate.getTime() === requestedDate.getTime() &&
           slot.isAvailable === false &&
           ((startTime >= slot.startTime && startTime < slot.endTime) ||
            (endTime > slot.startTime && endTime <= slot.endTime) ||
            (startTime <= slot.startTime && endTime >= slot.endTime));
  });
  
  return !conflictingSlot;
};

// Instance method to block a date
availabilitySchema.methods.blockDate = function(date, reason = '') {
  const blockedDate = {
    date: new Date(date),
    reason: reason,
    isRecurring: false
  };
  
  this.blockedDates.push(blockedDate);
  return this.save();
};

// Instance method to unblock a date
availabilitySchema.methods.unblockDate = function(date) {
  this.blockedDates = this.blockedDates.filter(blockedDate => {
    const blockedDateOnly = new Date(blockedDate.date.toDateString());
    const requestedDateOnly = new Date(date.toDateString());
    return blockedDateOnly.getTime() !== requestedDateOnly.getTime();
  });
  
  return this.save();
};

// Static method to get available guides for a specific date and time
availabilitySchema.statics.getAvailableGuides = async function(date, startTime, endTime, location = null) {
  const Guide = require('./Guide');
  
  // First, get all active availability records
  const availabilityRecords = await this.find({ status: 'active' })
    .populate('guide_id');
  
  // Filter guides who are available
  const availableGuides = availabilityRecords.filter(record => {
    return record.isAvailable(date, startTime, endTime);
  });
  
  // If location is specified, filter by location
  if (location) {
    const locationFilteredGuides = availableGuides.filter(record => {
      const guide = record.guide_id;
      return guide.primaryLocation.state.toLowerCase().includes(location.toLowerCase()) ||
             guide.primaryLocation.city.toLowerCase().includes(location.toLowerCase());
    });
    
    return locationFilteredGuides.map(record => record.guide_id);
  }
  
  return availableGuides.map(record => record.guide_id);
};

module.exports = mongoose.model('Availability', availabilitySchema);

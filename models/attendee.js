const mongoose = require('mongoose');

const attendeeSchema = new mongoose.Schema(
  {
    uniqueCode: {
      type: String,
      required: true,
      unique: true,
      match: /^[1-9]\d{3}$/
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      trim: true,
      lowercase: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    hasWon: {
      type: Boolean,
      default: false
    },

    registrationSource: {
      type: String,
      enum: ['online', 'admin'],
      default: 'online'
    },

    confirmationTokenHash: {
      type: String,
      select: false
    },

    confirmationTokenExpiresAt: {
      type: Date,
      select: false
    }
  },
  {
    timestamps: true
  }
);

attendeeSchema.index(
  { confirmationTokenHash: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model('Attendee', attendeeSchema);

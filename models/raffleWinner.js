
const mongoose = require('mongoose');

const raffleWinnerSchema = new mongoose.Schema(
  {
    attendee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Attendee',
      required: true,
      unique: true
    },

    uniqueCode: {
      type: String,
      required: true
    },

    drawnAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  'RaffleWinner',
  raffleWinnerSchema
);


const { randomInt } = require('crypto');
const mongoose = require('mongoose');

const Attendee = require('../models/attendee');
const RaffleWinner = require('../models/raffleWinner');

// Draw one winner
const drawWinner = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    // Get everyone who has not won before
    const eligibleAttendees = await Attendee.find({
      hasWon: false
    })
      .select('_id fullName uniqueCode')
      .lean();

    if (eligibleAttendees.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'There are no eligible attendees left.'
      });
    }

    // Select a random attendee
    const randomIndex = randomInt(0, eligibleAttendees.length);
    const selectedAttendee = eligibleAttendees[randomIndex];

    let winner;

    await session.withTransaction(async () => {
      // Atomically mark the selected attendee as a winner
      const updatedAttendee = await Attendee.findOneAndUpdate(
        {
          _id: selectedAttendee._id,
          hasWon: false
        },
        {
          $set: { hasWon: true }
        },
        {
          new: true,
          session
        }
      );

      if (!updatedAttendee) {
        const error = new Error(
          'Selected attendee has already won. Please draw again.'
        );
        error.code = 'ATTENDEE_ALREADY_WON';
        throw error;
      }

      // Save the winner permanently
      const [savedWinner] = await RaffleWinner.create(
        [
          {
            attendee: updatedAttendee._id,
            uniqueCode: updatedAttendee.uniqueCode
          }
        ],
        { session }
      );

      winner = {
        id: updatedAttendee._id,
        fullName: updatedAttendee.fullName,
        uniqueCode: updatedAttendee.uniqueCode,
        drawnAt: savedWinner.drawnAt
      };
    });

    return res.status(201).json({
      success: true,
      message: 'Winner selected successfully.',
      winner
    });

  } catch (error) {
    if (error.code === 'ATTENDEE_ALREADY_WON') {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }

    next(error);
  } finally {
    await session.endSession();
  }
};

// Retrieve all previous winners
const getRaffleWinners = async (req, res, next) => {
  try {
    const winners = await RaffleWinner.find()
      .populate('attendee', 'fullName phone')
      .sort({ drawnAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: winners.length,
      winners
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  drawWinner,
  getRaffleWinners
};

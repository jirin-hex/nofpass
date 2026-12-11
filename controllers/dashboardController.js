
const mongoose = require('mongoose');

const Attendee = require('../models/attendee');
const RaffleWinner = require('../models/raffleWinner');

// Get dashboard statistics
const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalRegistrations,
      totalWinners,
      eligibleAttendees
    ] = await Promise.all([
      Attendee.countDocuments(),
      RaffleWinner.countDocuments(),
      Attendee.countDocuments({ hasWon: false })
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalRegistrations,
        eligibleAttendees,
        totalWinners
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all attendees with pagination and search
const getAllAttendees = async (req, res, next) => {
  try {
    let { page = 1, limit = 20, search = '' } = req.query;

    page = Math.max(1, parseInt(page, 10) || 1);
    limit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

    if (typeof search !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Invalid search parameter.'
      });
    }

    search = search.trim().slice(0, 100);

    const filter = {};

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.$or = [
        { fullName: { $regex: escapedSearch, $options: 'i' } },
        { phone: { $regex: escapedSearch, $options: 'i' } },
        { uniqueCode: search }
      ];
    }

    const [attendees, total] = await Promise.all([
      Attendee.find(filter)
        .select('-__v')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Attendee.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      attendees,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get one attendee by MongoDB ID
const getAttendee = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendee ID.'
      });
    }

    const attendee = await Attendee.findById(id)
      .select('-__v')
      .lean();

    if (!attendee) {
      return res.status(404).json({
        success: false,
        message: 'Attendee not found.'
      });
    }

    return res.status(200).json({
      success: true,
      attendee
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getAllAttendees,
  getAttendee
};

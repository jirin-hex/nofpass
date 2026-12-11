
const express = require('express');
const router = express.Router();

const protectAdmin = require('../middleware/authMiddleware');

const {
  getDashboardStats,
  getAllAttendees,
  getAttendee
} = require('../controllers/dashboardController');

// All dashboard routes require admin authentication.
router.use(protectAdmin);

router.get('/stats', getDashboardStats);
router.get('/attendees', getAllAttendees);
router.get('/attendees/:id', getAttendee);

module.exports = router;

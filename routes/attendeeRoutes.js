const express = require('express');
const router = express.Router();

const {
  registerAttendee,
  registerAttendeeByAdmin,
  getRegistrationConfirmation
} = require('../controllers/attendeeController');
const protectAdmin = require('../middleware/authMiddleware');

router.post('/register', registerAttendee);
router.get('/confirmation/:token', getRegistrationConfirmation);
router.post('/admin-register', protectAdmin, registerAttendeeByAdmin);

module.exports = router;


const express = require('express');
const router = express.Router();

const {
  loginAdmin,
  logoutAdmin
} = require('../controllers/adminController');

const protectAdmin = require('../middleware/authMiddleware');

// Public admin login
router.post('/login', loginAdmin);

// Protected admin logout
router.post('/logout', protectAdmin, logoutAdmin);

// Check authentication status
router.get('/me', protectAdmin, (req, res) => {
  res.status(200).json({
    success: true,
    admin: {
      id: req.admin._id,
      username: req.admin.username
    }
  });
});

module.exports = router;

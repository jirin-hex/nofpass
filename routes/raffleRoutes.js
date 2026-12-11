
const express = require('express');
const router = express.Router();

const {
  drawWinner,
  getRaffleWinners
} = require('../controllers/raffleController');

const protectAdmin = require('../middleware/authMiddleware');

router.use(protectAdmin);

router.post('/draw', drawWinner);

router.get('/winners', getRaffleWinners);

module.exports = router;

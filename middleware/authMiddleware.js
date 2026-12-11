
const jwt = require('jsonwebtoken');
const Admin = require('../models/admin');

const protectAdmin = async (req, res, next) => {
  try {
    const token = req.cookies.adminToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const admin = await Admin.findById(decoded.adminId)
      .select('-password');

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication.'
      });
    }

    req.admin = admin;

    next();
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session. Please log in again.'
      });
    }

    next(error);
  }
};

module.exports = protectAdmin;

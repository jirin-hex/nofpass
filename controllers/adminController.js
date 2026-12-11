
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Admin = require('../models/admin');

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: 8 * 60 * 60 * 1000
});

// ADMIN LOGIN
const loginAdmin = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (
      typeof username !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.'
      });
    }

    const admin = await Admin.findOne({
      username: username.trim().toLowerCase()
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      admin.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.'
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    const token = jwt.sign(
      { adminId: admin._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.cookie('adminToken', token, getCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      admin: {
        id: admin._id,
        username: admin.username
      }
    });

  } catch (error) {
    next(error);
  }
};

// ADMIN LOGOUT
const logoutAdmin = (req, res) => {
  const options = getCookieOptions();
  delete options.maxAge;

  res.clearCookie('adminToken', options);

  return res.status(200).json({
    success: true,
    message: 'Logout successful.'
  });
};

module.exports = {
  loginAdmin,
  logoutAdmin
};

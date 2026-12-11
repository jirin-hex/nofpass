
const bcrypt = require('bcryptjs');
const Admin = require('../models/admin');

const createAdmin = async () => {
  try {
    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;

    if (!username || !password) {
      throw new Error('Admin credentials are not configured.');
    }

    if (password.length < 12) {
      throw new Error('Admin password must be at least 12 characters.');
    }

    const existingAdmin = await Admin.findOne({ username });

    if (existingAdmin) {
      console.log('Admin account already exists.');
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await Admin.create({
      username,
      password: hashedPassword
    });

    console.log('Admin account created successfully.');

  } catch (error) {
    throw error;
  }
};

module.exports = createAdmin;

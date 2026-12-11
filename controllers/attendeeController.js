const crypto = require('crypto');
const { randomInt } = require('crypto');
const Attendee = require('../models/attendee');

const validateRegistration = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Invalid registration data.' };
  }

  let { fullName, email, phone } = body;

  if (typeof fullName !== 'string' || typeof phone !== 'string') {
    return { error: 'Full name and phone number are required.' };
  }

  fullName = fullName.trim().replace(/\s+/g, ' ');
  phone = phone.trim();

  if (fullName.length < 2 || fullName.length > 100) {
    return { error: 'Full name must be between 2 and 100 characters.' };
  }

  if (
    !/^\+?[0-9\s().-]{7,20}$/.test(phone) ||
    phone.replace(/\D/g, '').length < 7
  ) {
    return { error: 'Please provide a valid phone number.' };
  }

  if (email === undefined || email === null) email = '';
  if (typeof email !== 'string') return { error: 'Invalid email address.' };

  email = email.trim().toLowerCase();
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { error: 'Please provide a valid email address.' };
  }

  return { value: { fullName, phone, email } };
};

const createAttendee = async (req, res, next, registrationSource) => {
  try {
    const validation = validateRegistration(req.body);
    if (validation.error) {
      return res.status(400).json({ success: false, message: validation.error });
    }

    const { fullName, phone, email } = validation.value;
    const confirmationToken = crypto.randomBytes(32).toString('hex');
    const confirmationTokenHash = crypto
      .createHash('sha256')
      .update(confirmationToken)
      .digest('hex');
    const confirmationTokenExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const MAX_ATTEMPTS = 50;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const uniqueCode = String(randomInt(1000, 10000));

      try {
        const attendee = await Attendee.create({
          uniqueCode,
          fullName,
          phone,
          registrationSource,
          confirmationTokenHash,
          confirmationTokenExpiresAt,
          ...(email && { email })
        });

        return res.status(201).json({
          success: true,
          message: 'Registration successful.',
          confirmationToken,
          attendee: {
            fullName: attendee.fullName,
            uniqueCode: attendee.uniqueCode
          }
        });
      } catch (error) {
        if (error.code === 11000 && error.keyPattern?.uniqueCode) continue;
        throw error;
      }
    }

    return res.status(503).json({
      success: false,
      message: 'Unable to generate a registration ID. Please try again.'
    });
  } catch (error) {
    next(error);
  }
};

const registerAttendee = (req, res, next) =>
  createAttendee(req, res, next, 'online');

const registerAttendeeByAdmin = (req, res, next) =>
  createAttendee(req, res, next, 'admin');

const getRegistrationConfirmation = async (req, res, next) => {
  try {
    const { token } = req.params;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(404).json({ success: false, message: 'Confirmation not found or expired.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const attendee = await Attendee.findOne({
      confirmationTokenHash: tokenHash,
      confirmationTokenExpiresAt: { $gt: new Date() }
    }).select('+confirmationTokenHash +confirmationTokenExpiresAt').lean();

    if (!attendee) {
      return res.status(404).json({ success: false, message: 'Confirmation not found or expired.' });
    }

    return res.status(200).json({
      success: true,
      attendee: {
        fullName: attendee.fullName,
        uniqueCode: attendee.uniqueCode,
        createdAt: attendee.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerAttendee,
  registerAttendeeByAdmin,
  getRegistrationConfirmation
};

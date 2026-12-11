
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const path = require('path');

const connectDB = require('./config/db');
const createAdmin = require('./config/createAdmin');

const attendeeRoutes = require('./routes/attendeeRoutes');
const adminRoutes = require('./routes/adminRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const raffleRoutes = require('./routes/raffleRoutes');

const app = express();

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

if (NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      connectSrc: ["'self'"],
      upgradeInsecureRequests: NODE_ENV === 'production' ? [] : null
    }
  }
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({
  extended: false,
  limit: '10kb'
}));

app.use(cookieParser());

app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: NODE_ENV === 'production' ? '1d' : 0
}));

// Health check
app.get('/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    application: 'NOFPASS',
    database: databaseConnected ? 'connected' : 'disconnected'
  });
});

// Frontend pages
const viewsDirectory = path.join(__dirname, 'views');
app.get('/', (req, res) => res.redirect('/register'));
app.get('/register', (req, res) => res.sendFile(path.join(viewsDirectory, 'register.html')));
app.get('/registration/confirmation', (req, res) => {
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.sendFile(path.join(viewsDirectory, 'confirmation.html'));
});
app.get('/admin/login', (req, res) => res.sendFile(path.join(viewsDirectory, 'login.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(viewsDirectory, 'dashboard.html')));
app.get('/admin/attendees', (req, res) => res.sendFile(path.join(viewsDirectory, 'attendees.html')));
app.get('/admin/raffle', (req, res) => res.sendFile(path.join(viewsDirectory, 'raffle.html')));
app.get('/admin/presentation', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(viewsDirectory, 'presentation.html'));
});
app.get('/admin/winners', (req, res) => res.sendFile(path.join(viewsDirectory, 'winners.html')));

// API routes
app.use('/api/attendees', attendeeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/raffle', raffleRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Resource not found.'
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);

  const statusCode = err.status || 500;

  res.status(statusCode).json({
    success: false,
    message: statusCode >= 500
      ? 'An unexpected error occurred.'
      : err.message
  });
});

// Start server
const startServer = async () => {
  try {
    await connectDB();
    await createAdmin();

    const server = app.listen(PORT, () => {
      console.log(
        `NOFPASS running in ${NODE_ENV} mode on port ${PORT}`
      );
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down...`);

      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };

    process.once('SIGTERM', () => shutdown('SIGTERM'));
    process.once('SIGINT', () => shutdown('SIGINT'));

  } catch (error) {
    console.error('Application startup failed:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;

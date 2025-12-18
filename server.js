const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

// Import configurations
const config = require('./config');
const connectDB = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth');
const templeRoutes = require('./routes/temples');
const reviewRoutes = require('./routes/reviews');
const guideRoutes = require('./routes/guides');
const bookingRoutes = require('./routes/bookings');
const earningsRoutes = require('./routes/earnings');
const availabilityRoutes = require('./routes/availability');
const contactRoutes = require('./routes/contact');

// Connect to database
connectDB();

const app = express();

// ✅ FIX: Enable trust proxy for Nginx reverse proxy
// This must be set BEFORE any middleware that uses req.ip
app.set('trust proxy', 1);

// Security middleware - Configure Helmet to work with CORS
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS configuration with support for multiple origins and preflight
const allowedOrigins = (config.CORS_ORIGIN || '').split(',').map(o => o.trim()).filter(Boolean);
const localhostRegex = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.\d+\.\d+)(:\d+)?$/i;

// More permissive CORS for development
const corsOptions = {
  origin: function(origin, callback) {
    console.log(`🔍 CORS Request from origin: ${origin || 'undefined'}`);
    
    // In development, allow all origins - return the origin itself (not true) when credentials is true
    if (config.NODE_ENV === 'development') {
      console.log(`✅ CORS: Development mode - Allowing origin: ${origin || '*'}`);
      // Return the origin itself to allow it with credentials
      return callback(null, origin || true);
    }
    
    // Allow requests with no origin (like mobile apps, Postman, curl)
    if (!origin) {
      console.log(`✅ CORS: Allowing request with no origin`);
      return callback(null, true);
    }
    
    // Allow any localhost or local network origin
    if (localhostRegex.test(origin)) {
      console.log(`✅ CORS: Allowing localhost/local network origin: ${origin}`);
      return callback(null, origin);
    }
    
    // Allow if origin matches allowedOrigins
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      console.log(`✅ CORS: Allowing configured origin: ${origin}`);
      return callback(null, origin);
    }
    
    // Log rejected origins for debugging
    console.log(`❌ CORS: Rejected origin: ${origin}`);
    // In development, still allow it
    if (config.NODE_ENV === 'development') {
      console.log(`⚠️ CORS: Development mode - Allowing anyway`);
      return callback(null, origin || true);
    }
    return callback(new Error(`Not allowed by CORS: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
    'user-id',
    'User-Id',
    'X-Requested-With'
  ],
  exposedHeaders: [
    'Content-Length', 
    'Content-Type', 
    'Set-Cookie',
    'Access-Control-Allow-Origin',
    'Access-Control-Allow-Credentials'
  ],
  optionsSuccessStatus: 204,
  preflightContinue: false,
  maxAge: 86400 // 24 hours
};

// Apply CORS middleware - MUST be before routes
// This handles both preflight (OPTIONS) and actual requests
app.use(cors(corsOptions));

// Explicitly handle preflight requests for all routes
app.options('*', cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Body parsing middleware + malformed JSON handler
app.use(express.json({ limit: '10mb' }));
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
  }
  next();
});
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parser middleware
app.use(cookieParser());

// Logging middleware
if (config.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: config.NODE_ENV
  });
});

// API routes with /api prefix to match frontend configuration
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/temples', templeRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/guides', guideRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/earnings', earningsRoutes);
app.use('/api/v1/availability', availabilityRoutes);
app.use('/api/v1/contact', contactRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Temple Directory API',
    version: '1.0.0',
    documentation: '/api/docs'
  });
});

// Helper function to set CORS headers on response
const setCorsHeaders = (req, res) => {
  const origin = req.headers.origin;
  if (origin) {
    // In development, allow any origin
    if (config.NODE_ENV === 'development' || localhostRegex.test(origin) || allowedOrigins.includes(origin)) {
      res.header('Access-Control-Allow-Origin', origin);
      res.header('Access-Control-Allow-Credentials', 'true');
    }
  } else if (config.NODE_ENV === 'development') {
    res.header('Access-Control-Allow-Origin', '*');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin, user-id, User-Id');
};

// 404 handler
app.use('*', (req, res) => {
  setCorsHeaders(req, res);
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  // Set CORS headers on error responses
  setCorsHeaders(req, res);

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map(val => val.message).join(', ');
    return res.status(400).json({
      success: false,
      message: message
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field} already exists`;
    return res.status(400).json({
      success: false,
      message: message
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expired'
    });
  }

  // Default error
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = config.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${config.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => {
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.log(`Error: ${err.message}`);
  process.exit(1);
});

module.exports = app;
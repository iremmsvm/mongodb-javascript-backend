const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
exports.app = app;

// Import routes
const categoriesRouter = require('./routes/categories');
const carilerRouter = require('./routes/cariler');
const brandsRouter = require('./routes/brands');
const urunlerRouter = require('./routes/urunler');
const projectsRouter = require('./routes/projects');
const panelRoutes = require('./routes/panel');


// Middleware
app.use(helmet());
app.use(morgan('combined'));

app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:4200',
    'http://localhost:4200',
    'http://127.0.0.1:4200'
  ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Cache-Control', 'Pragma', 'Expires'],
  credentials: true
}));

// ✅ Cache control middleware - GET istekleri için cache'i devre dışı bırak
app.use((req, res, next) => {
  if (req.method === 'GET') {
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
  }
  next();
});

app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// MongoDB bağlantısı
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/category_management', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

connectDB();

// ✅ Request logging middleware - Debug için
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  next();
});

// Routes
app.use('/api/categories', categoriesRouter);
app.use('/api/cariler', carilerRouter);
app.use('/api/brands', brandsRouter);
app.use('/api/urunler', urunlerRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/panel', panelRoutes); // ✅ Eksik olan bu


// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    mongodb: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'
  });
});

// API info endpoint
app.get('/api', (req, res) => {
  res.json({
    message: 'API Server is running',
    version: '1.0.0',
    endpoints: {
      categories: '/api/categories',
      brands: '/api/brands',
      caris: '/api/caris',
      urunler: '/api/urunler', // ✅ Düzeltildi (önceden /api/uruns yazıyordu)
      projects: '/api/projects',
      panel: '/api/panel', // ✅ Panel endpoint eklendi
      health: '/health'
    }
  });
});

// ✅ API test endpoint - Urunler için özel test endpoint
app.get('/test/urunler', async (req, res) => {
  try {
    const Urun = require('./models/Urun');
    const count = await Urun.countDocuments();
    res.json({
      success: true,
      message: 'Urunler test endpoint çalışıyor',
      totalUruns: count,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Test endpoint hatası',
      error: error.message
    });
  }
});

// ✅ API test endpoint - Projects için özel test endpoint
app.get('/test/projects', async (req, res) => {
  try {
    const Project = require('./models/Project');
    const count = await Project.countDocuments();
    res.json({
      success: true,
      message: 'Projects test endpoint çalışıyor',
      totalProjects: count,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Test endpoint hatası',
      error: error.message
    });
  }
});

// ✅ API test endpoint - Panel için özel test endpoint
app.get('/test/panel', async (req, res) => {
  try {
    const Panel = require('./models/Panel');
    const count = await Panel.countDocuments();
    res.json({
      success: true,
      message: 'Panel test endpoint çalışıyor',
      totalPanels: count,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Panel test endpoint hatası',
      error: error.message
    });
  }
});

// 404 handler
app.use((req, res) => {
  console.log(`404 - Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    availableRoutes: [
      // Existing routes
      'GET /api/urunler/list',
      'GET /api/urunler/stats',
      'GET /api/urunler/list/:id',
      'POST /api/urunler',
      'PUT /api/urunler/list/:id',
      'DELETE /api/urunler/list/:id',
      'PATCH /api/urunler/list/:id/toggle-status',
      // Panel routes
      'GET /api/panel/data',
      'POST /api/panel/data',
      'PUT /api/panel/data/:id',
      'POST /api/panel/process/update',
      'GET /api/panel/statistics',
      'GET /api/panel/settings/:userId',
      'POST /api/panel/settings/:userId',
      'DELETE /api/panel/data/:id',
      'GET /api/panel/list'
    ]
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: errors
    });
  }
  
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `${field} already exists`
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format'
    });
  }
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
  console.log(`🔍 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 API Info: http://localhost:${PORT}/api`);
  console.log(`🧪 Test Urunler: http://localhost:${PORT}/test/urunler`);
  console.log(`📋 Test Panel: http://localhost:${PORT}/test/panel`);
});
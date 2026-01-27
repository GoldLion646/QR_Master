const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const productRoutes = require('./routes/products');
const paymentRoutes = require('./routes/payments');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir));
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});
// Database connection
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/qrtp-shop';
mongoose.connect(mongoUri)
.then(() => console.log('MongoDB connected successfully'))
.catch((err) => {
  console.error('MongoDB connection error:', err);
  console.log('Note: Make sure MongoDB is running or provide a valid MONGODB_URI');
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'QR Master Checkout API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      payments: '/api/payments'
    }
  });
});

// Routes
app.use('/api/products', productRoutes);
app.use('/api/payments', paymentRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'QR Master Checkout API is running',
    timestamp: new Date().toISOString()
  });
});

// 404 handler (must come before error handler)
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(err.status || 500).json({ 
    error: err.message || 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});



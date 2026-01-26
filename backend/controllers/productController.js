const Product = require('../models/Product');
const QRCode = require('qrcode');
const { resizeImage } = require('../utils/imageResize');
const path = require('path');
const fs = require('fs');

// Get all products
exports.getAllProducts = async (req, res) => {
  try {
    // If admin query parameter is set, return all products (including inactive)
    const includeInactive = req.query.admin === 'true';
    const query = includeInactive ? {} : { active: true };
    const products = await Product.find(query).sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get product by ID
exports.getProductById = async (req, res) => {
  try {
    // Validate MongoDB ObjectId format
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid product ID format' });
    }
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Get product by QR code
exports.getProductByQR = async (req, res) => {
  try {
    const product = await Product.findOne({ qrCode: req.params.qrCode, active: true });
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Create product
exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, currency, image } = req.body;
    
    // Validate required fields
    if (!name || !price) {
      return res.status(400).json({ error: 'Name and price are required' });
    }
    
    // Handle file upload if present
    let imageUrl = image || '';
    if (req.file) {
      try {
        // Resize image to 290x170
        const tempPath = req.file.path;
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const resizedPath = path.join(path.dirname(tempPath), `product-${uniqueSuffix}.jpg`);
        
        await resizeImage(tempPath, resizedPath);
        
        const filename = path.basename(resizedPath);
        const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
        imageUrl = `${backendUrl}/uploads/${filename}`;
      } catch (error) {
        console.error('Error processing image:', error);
        // If resize fails, use original file
        const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
        imageUrl = `${backendUrl}/uploads/${req.file.filename}`;
      }
    }
    
    const product = new Product({
      name,
      description: description || '',
      price: parseFloat(price),
      currency: currency || 'USD',
      image: imageUrl,
      qrCode: '' // Will be set after saving
    });
    
    await product.save();
    
    // Generate QR code with actual product ID
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrData = `${frontendUrl}/product/${product._id}`;
    const qrCodeDataUrl = await QRCode.toDataURL(qrData);
    
    // Update product with QR code
    product.qrCode = qrData;
    await product.save();
    
    // Add QR code image to response
    const productResponse = product.toObject();
    productResponse.qrCodeImage = qrCodeDataUrl;
    
    res.status(201).json(productResponse);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const { name, description, price, currency, image, active } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    // Handle file upload if present
    let imageUrl = image;
    if (req.file) {
      try {
        // Delete old image if it exists and is in uploads folder
        if (product.image && (product.image.includes('/uploads/') || product.image.startsWith('/uploads/'))) {
          const filename = product.image.split('/').pop();
          const oldImagePath = path.join(__dirname, '..', 'uploads', filename);
          if (fs.existsSync(oldImagePath)) {
            fs.unlinkSync(oldImagePath);
          }
        }
        
        // Resize image to 290x170
        const tempPath = req.file.path;
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const resizedPath = path.join(path.dirname(tempPath), `product-${uniqueSuffix}.jpg`);
        
        await resizeImage(tempPath, resizedPath);
        
        const filename = path.basename(resizedPath);
        const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
        imageUrl = `${backendUrl}/uploads/${filename}`;
      } catch (error) {
        console.error('Error processing image:', error);
        // If resize fails, use original file
        const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
        imageUrl = `${backendUrl}/uploads/${req.file.filename}`;
      }
    }
    
    // Update fields
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = parseFloat(price);
    if (currency !== undefined) product.currency = currency;
    if (imageUrl !== undefined) product.image = imageUrl;
    if (active !== undefined) product.active = active;
    
    // Regenerate QR code if product ID or frontend URL might have changed
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrData = `${frontendUrl}/product/${product._id}`;
    product.qrCode = qrData;
    
    await product.save();
    
    res.json(product);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

// Delete product (soft delete)
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { active: false },
      { new: true }
    );
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Generate QR code for product
exports.generateQRCode = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrData = `${frontendUrl}/product/${product._id}`;
    const qrCodeDataUrl = await QRCode.toDataURL(qrData);
    
    product.qrCode = qrData;
    await product.save();
    
    res.json({ qrCode: qrData, qrCodeImage: qrCodeDataUrl });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};


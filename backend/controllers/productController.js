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
    const { name, description, price, currency, image, images: imagesJson } = req.body;
    
    // Validate required fields
    if (!name || !price) {
      return res.status(400).json({ error: 'Name and price are required' });
    }
    
    // Handle multiple file uploads if present
    let imageUrls = [];
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    
    if (req.files && req.files.length > 0) {
      // Process each uploaded file
      for (const file of req.files) {
        try {
          const tempPath = file.path;
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const resizedPath = path.join(path.dirname(tempPath), `product-${uniqueSuffix}.jpg`);
          
          const finalPath = await resizeImage(tempPath, resizedPath);
          
          const filename = path.basename(finalPath);
          imageUrls.push(`${backendUrl}/uploads/${filename}`);
        } catch (error) {
          console.error('Error processing image:', error);
          // If resize fails, use original file
          const originalExt = path.extname(file.originalname).toLowerCase();
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const fallbackPath = path.join(path.dirname(file.path), `product-${uniqueSuffix}${originalExt || '.jpg'}`);
          fs.copyFileSync(file.path, fallbackPath);
          fs.unlinkSync(file.path);
          imageUrls.push(`${backendUrl}/uploads/${path.basename(fallbackPath)}`);
        }
      }
    } else if (imagesJson) {
      // Handle JSON array of image URLs from frontend
      try {
        const parsedImages = typeof imagesJson === 'string' ? JSON.parse(imagesJson) : imagesJson;
        imageUrls = Array.isArray(parsedImages) ? parsedImages : [];
      } catch (e) {
        console.error('Error parsing images JSON:', e);
      }
    } else if (image) {
      // Backward compatibility: single image
      imageUrls = [image];
    }
    
    // Set primary image (first image) for backward compatibility
    const primaryImage = imageUrls.length > 0 ? imageUrls[0] : '';
    
    const product = new Product({
      name,
      description: description || '',
      price: parseFloat(price),
      currency: currency || 'USD',
      image: primaryImage, // Backward compatibility
      images: imageUrls,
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
    const { name, description, price, currency, image, images: imagesJson, active, existingImages } = req.body;
    
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    let newImageUrls = [];
    
    // First, add existing images that user wants to keep
    if (existingImages) {
      // existingImages can be a single string or array of strings
      if (Array.isArray(existingImages)) {
        newImageUrls.push(...existingImages);
      } else {
        newImageUrls.push(existingImages);
      }
    }
    
    // Handle multiple file uploads if present
    if (req.files && req.files.length > 0) {
      // Process each uploaded file
      for (const file of req.files) {
        try {
          const tempPath = file.path;
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const resizedPath = path.join(path.dirname(tempPath), `product-${uniqueSuffix}.jpg`);
          
          const finalPath = await resizeImage(tempPath, resizedPath);
          
          const filename = path.basename(finalPath);
          newImageUrls.push(`${backendUrl}/uploads/${filename}`);
        } catch (error) {
          console.error('Error processing image:', error);
          // If resize fails, use original file
          const originalExt = path.extname(file.originalname).toLowerCase();
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          const fallbackPath = path.join(path.dirname(file.path), `product-${uniqueSuffix}${originalExt || '.jpg'}`);
          fs.copyFileSync(file.path, fallbackPath);
          fs.unlinkSync(file.path);
          newImageUrls.push(`${backendUrl}/uploads/${path.basename(fallbackPath)}`);
        }
      }
    } else if (imagesJson) {
      // Handle JSON array of image URLs from frontend (backward compatibility)
      try {
        const parsedImages = typeof imagesJson === 'string' ? JSON.parse(imagesJson) : imagesJson;
        const urls = Array.isArray(parsedImages) ? parsedImages : [];
        // Only add if not already added from existingImages
        urls.forEach(url => {
          if (!newImageUrls.includes(url)) {
            newImageUrls.push(url);
          }
        });
      } catch (e) {
        console.error('Error parsing images JSON:', e);
      }
    } else if (image !== undefined) {
      // Backward compatibility: single image
      if (image && !newImageUrls.includes(image)) {
        newImageUrls.push(image);
      }
    }
    
    // Update fields
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = parseFloat(price);
    if (currency !== undefined) product.currency = currency;
    if (active !== undefined) product.active = active;
    
    // Update images if new ones were provided
    if (newImageUrls.length > 0 || imagesJson !== undefined || image !== undefined) {
      product.images = newImageUrls;
      // Update primary image for backward compatibility
      product.image = newImageUrls.length > 0 ? newImageUrls[0] : '';
    }
    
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


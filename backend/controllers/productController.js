const Product = require('../models/Product');
const QRCode = require('qrcode');
const { uploadToCloudinary, deleteFromCloudinary } = require('../utils/cloudinary');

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
    
    // Debug: Log request info
    console.log('Create product request:', {
      hasFiles: !!req.files,
      filesCount: req.files?.length || 0,
      bodyKeys: Object.keys(req.body)
    });
    
    // Handle multiple file uploads if present
    let imageUrls = [];
    
    if (req.files && req.files.length > 0) {
      // Upload each file to Cloudinary
      for (const file of req.files) {
        try {
          // Validate file buffer exists
          if (!file.buffer) {
            console.error('File buffer is missing for file:', file.originalname);
            throw new Error(`File buffer is missing for ${file.originalname}`);
          }
          
          console.log(`Uploading ${file.originalname} to Cloudinary...`);
          const result = await uploadToCloudinary(file.buffer, 'qr-master/products');
          
          if (!result || !result.secure_url) {
            throw new Error('Cloudinary upload succeeded but no URL returned');
          }
          
          console.log(`Successfully uploaded ${file.originalname}: ${result.secure_url}`);
          imageUrls.push(result.secure_url);
        } catch (error) {
          console.error('Error uploading image to Cloudinary:', error);
          return res.status(500).json({ 
            error: `Failed to upload image ${file.originalname}: ${error.message}` 
          });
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
      // Upload each file to Cloudinary
      for (const file of req.files) {
        try {
          // Validate file buffer exists
          if (!file.buffer) {
            console.error('File buffer is missing for file:', file.originalname);
            throw new Error(`File buffer is missing for ${file.originalname}`);
          }
          
          console.log(`Uploading ${file.originalname} to Cloudinary...`);
          const result = await uploadToCloudinary(file.buffer, 'qr-master/products');
          
          if (!result || !result.secure_url) {
            throw new Error('Cloudinary upload succeeded but no URL returned');
          }
          
          console.log(`Successfully uploaded ${file.originalname}: ${result.secure_url}`);
          newImageUrls.push(result.secure_url);
        } catch (error) {
          console.error('Error uploading image to Cloudinary:', error);
          return res.status(500).json({ 
            error: `Failed to upload image ${file.originalname}: ${error.message}` 
          });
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
      // Delete old images from Cloudinary that are no longer in use
      const oldImages = product.images || [];
      const imagesToDelete = oldImages.filter(oldImg => !newImageUrls.includes(oldImg));
      
      // Delete old images from Cloudinary (only if they're Cloudinary URLs)
      for (const oldImg of imagesToDelete) {
        if (oldImg && oldImg.includes('cloudinary.com')) {
          try {
            await deleteFromCloudinary(oldImg);
          } catch (error) {
            console.error('Error deleting old image from Cloudinary:', error);
            // Continue even if deletion fails
          }
        }
      }
      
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


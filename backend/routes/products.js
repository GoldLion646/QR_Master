const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const upload = require('../middleware/upload');

// Get all products
router.get('/', productController.getAllProducts);

// Get product by QR code (must come before /:id to avoid route conflicts)
router.get('/qr/:qrCode', productController.getProductByQR);

// Get product by ID
router.get('/:id', productController.getProductById);

// Create product (with file upload support - multiple images)
router.post('/', upload.array('images', 10), productController.createProduct);

// Update product (with file upload support - multiple images)
router.put('/:id', upload.array('images', 10), productController.updateProduct);

// Delete product
router.delete('/:id', productController.deleteProduct);

// Generate QR code
router.post('/:id/qrcode', productController.generateQRCode);

module.exports = router;


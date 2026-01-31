const multer = require('multer');
const path = require('path');

// Configure multer for memory storage (files will be uploaded to Cloudinary)
const storage = multer.memoryStorage();

// File filter - only allow images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    console.log(`File accepted: ${file.originalname}, mimetype: ${file.mimetype}`);
    return cb(null, true);
  } else {
    console.log(`File rejected: ${file.originalname}, mimetype: ${file.mimetype}`);
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit (increased for Cloudinary)
  },
  fileFilter: fileFilter
});

module.exports = upload;


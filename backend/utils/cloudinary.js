const cloudinary = require('cloudinary').v2;
const { Readable } = require('stream');

// Check if Cloudinary is configured
const isCloudinaryConfigured = () => {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
};

// Configure Cloudinary if credentials are available
if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  console.log('Cloudinary configured successfully');
} else {
  console.warn('Warning: Cloudinary credentials not found. Image uploads will fail. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your .env file.');
}

/**
 * Upload image to Cloudinary
 * @param {Buffer} fileBuffer - File buffer from multer
 * @param {string} folder - Cloudinary folder name (optional)
 * @returns {Promise<Object>} - Cloudinary upload result with secure_url
 */
async function uploadToCloudinary(fileBuffer, folder = 'qr-master/products') {
  // Check if Cloudinary is configured
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in your .env file.');
  }

  // Validate file buffer
  if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
    throw new Error('Invalid file buffer provided');
  }

  return new Promise((resolve, reject) => {
    try {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: folder,
          resource_type: 'image',
          transformation: [
            {
              quality: 'auto',
              fetch_format: 'auto'
            }
          ]
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            reject(new Error(`Cloudinary upload failed: ${error.message}`));
          } else {
            resolve(result);
          }
        }
      );

      // Convert buffer to stream
      const bufferStream = new Readable();
      bufferStream.push(fileBuffer);
      bufferStream.push(null);
      
      bufferStream.pipe(uploadStream);
      
      // Handle stream errors
      bufferStream.on('error', (error) => {
        console.error('Stream error:', error);
        reject(new Error(`Stream error: ${error.message}`));
      });
      
      uploadStream.on('error', (error) => {
        console.error('Upload stream error:', error);
        reject(new Error(`Upload stream error: ${error.message}`));
      });
    } catch (error) {
      console.error('Error creating upload stream:', error);
      reject(new Error(`Failed to create upload stream: ${error.message}`));
    }
  });
}

/**
 * Delete image from Cloudinary
 * @param {string} publicId - Cloudinary public ID or URL
 * @returns {Promise<Object>} - Deletion result
 */
async function deleteFromCloudinary(publicId) {
  try {
    // Extract public_id from URL if full URL is provided
    let actualPublicId = publicId;
    if (publicId.includes('cloudinary.com')) {
      // Extract public_id from URL
      const urlParts = publicId.split('/');
      const filename = urlParts[urlParts.length - 1];
      const folderIndex = urlParts.indexOf('upload');
      if (folderIndex !== -1 && folderIndex < urlParts.length - 2) {
        const folderParts = urlParts.slice(folderIndex + 2, -1);
        actualPublicId = folderParts.length > 0 
          ? `${folderParts.join('/')}/${filename.split('.')[0]}`
          : filename.split('.')[0];
      } else {
        actualPublicId = filename.split('.')[0];
      }
    }

    const result = await cloudinary.uploader.destroy(actualPublicId);
    return result;
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    throw error;
  }
}

module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary,
  cloudinary,
  isCloudinaryConfigured
};


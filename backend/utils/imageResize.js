const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

/**
 * Resize image to 290x170 pixels
 * @param {string} inputPath - Path to the input image file
 * @param {string} outputPath - Path where the resized image should be saved
 * @returns {Promise<string>} - Path to the resized image
 */
async function resizeImage(inputPath, outputPath) {
  try {
    await sharp(inputPath)
      .resize(290, 170, {
        fit: 'cover',
        position: 'center'
      })
      .toFile(outputPath);
    
    // Delete original file after resizing
    if (fs.existsSync(inputPath)) {
      fs.unlinkSync(inputPath);
    }
    
    return outputPath;
  } catch (error) {
    console.error('Error resizing image:', error);
    throw error;
  }
}

module.exports = { resizeImage };


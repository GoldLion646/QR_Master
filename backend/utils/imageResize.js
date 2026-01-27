const path = require('path');
const fs = require('fs');

/**
 * Process image - keeps original quality and resolution
 * Just moves the file to the final location
 * @param {string} inputPath - Path to the input image file
 * @param {string} outputPath - Path where the image should be saved
 * @returns {Promise<string>} - Path to the processed image
 */
async function resizeImage(inputPath, outputPath) {
  try {
    // Keep original file extension
    const inputExt = path.extname(inputPath).toLowerCase();
    const outputDir = path.dirname(outputPath);
    const outputBase = path.basename(outputPath, path.extname(outputPath));
    
    // Create final path with original extension
    const finalOutputPath = path.join(outputDir, `${outputBase}${inputExt || '.jpg'}`);
    
    // Simply move/copy the file without any processing
    fs.copyFileSync(inputPath, finalOutputPath);
    
    // Delete original temp file
    if (fs.existsSync(inputPath)) {
      fs.unlinkSync(inputPath);
    }
    
    return finalOutputPath;
  } catch (error) {
    console.error('Error processing image:', error);
    throw error;
  }
}

module.exports = { resizeImage };


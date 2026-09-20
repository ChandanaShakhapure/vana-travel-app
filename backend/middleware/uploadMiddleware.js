// This file configures Multer for handling file uploads (travel photos).
// It ensures the upload directory exists, creates safe and unique filenames,
// restricts uploads to image files (JPEG, PNG, WEBP, GIF),
// and enforces a maximum file size limit of 5 megabytes.

const multer = require('multer');
const path = require('path');
const fs = require('fs');

/**
 * What is Multer?
 * Normally, Express can parse JSON text bodies easily. But when users upload files
 * (like travel photos), data is sent as 'multipart/form-data'.
 * Multer is the library that receives this binary stream and saves the file to disk.
 */

// Define the folder on the server where uploaded photos will be stored
const uploadsDir = path.join(__dirname, '../uploads');

// Step 1: Ensure the uploads folder exists before accepting files.
// If it does not exist, fs.mkdirSync creates it automatically.
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Step 2: Configure disk storage rules
const storage = multer.diskStorage({
  // Tell Multer which folder to put files into
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },

  // Tell Multer how to name each incoming file
  filename: function (req, file, cb) {
    // Extract the file extension in lowercase (e.g., ".jpg" or ".png")
    const ext = path.extname(file.originalname).toLowerCase();

    // Clean up the original filename: replace special characters or spaces with underscores
    const sanitizedBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_');

    // Why create a unique suffix:
    // If two users upload "photo.jpg", we do NOT want one to overwrite the other!
    // We combine the current timestamp with a random number to guarantee uniqueness.
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;

    // Result example: "vacation_sunset-1712345678901-492817294.jpg"
    cb(null, `${sanitizedBase}-${uniqueSuffix}${ext}`);
  }
});

// Step 3: Validate file types before accepting them
const fileFilter = (req, file, cb) => {
  // Allow common safe image formats
  const allowedExtensions = /jpeg|jpg|png|webp|gif/;
  const allowedMimeTypes = /^image\/(jpeg|png|webp|gif)$/;

  const isExtensionValid = allowedExtensions.test(
    path.extname(file.originalname).toLowerCase()
  );
  const isMimeTypeValid = allowedMimeTypes.test(file.mimetype);

  // Both extension and mime type must match an accepted image format
  if (isExtensionValid && isMimeTypeValid) {
    cb(null, true); // Accept the file
  } else {
    cb(
      new Error(
        'Invalid file type. Only JPEG, JPG, PNG, WEBP, and GIF images are allowed.'
      ),
      false // Reject the file
    );
  }
};

// Step 4: Assemble the Multer configuration
const upload = multer({
  storage: storage,
  limits: {
    // 5MB maximum file size (5 * 1024 * 1024 bytes)
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: fileFilter
});

module.exports = upload;

// Receives and validates uploaded travel photos.
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { isNetlifyRuntime } = require('../config/runtime');
const uploadsDir = path.join(__dirname, '../uploads');

// Netlify stores uploaded files in memory and then in Blobs, so it must not
// create a local uploads directory in the read-only function runtime.
if (!isNetlifyRuntime && !fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = isNetlifyRuntime
  ? multer.memoryStorage()
  : multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      const sanitizedBase = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_');
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${sanitizedBase}-${uniqueSuffix}${ext}`);
    }
  });

const fileFilter = (req, file, cb) => {
  const allowedExtensions = /jpeg|jpg|png|webp|gif/;
  const allowedMimeTypes = /^image\/(jpeg|png|webp|gif)$/;

  const isExtensionValid = allowedExtensions.test(
    path.extname(file.originalname).toLowerCase()
  );
  const isMimeTypeValid = allowedMimeTypes.test(file.mimetype);

  if (isExtensionValid && isMimeTypeValid) {
    cb(null, true);
  } else {
    cb(
      new Error(
        'Invalid file type. Only JPEG, JPG, PNG, WEBP, and GIF images are allowed.'
      ),
      false
    );
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter
});

module.exports = upload;
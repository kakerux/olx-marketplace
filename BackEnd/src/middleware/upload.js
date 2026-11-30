// BackEnd/src/middleware/upload.js
//
// Saves uploaded photos to BackEnd/uploads and puts them on req.files.
// Needs: npm install multer

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { MAX_PHOTOS, MAX_PHOTO_MB } = require('../config/limits');

// BackEnd/uploads (this file lives in BackEnd/src/middleware)
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    // random name, so nobody can overwrite a file or sneak in a path
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ALLOWED[file.mimetype]}`),
  }),
  fileFilter: (req, file, cb) =>
    ALLOWED[file.mimetype] ? cb(null, true) : cb(new Error('Only JPG, PNG or WebP photos are allowed')),
  limits: { fileSize: MAX_PHOTO_MB * 1024 * 1024 },
});

// Wrapper that turns multer's errors into a clean 400 message
const uploadImages = (req, res, next) => {
  upload.array('images', MAX_PHOTOS)(req, res, (err) => {
    if (!err) return next();

    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') message = `Each photo must be under ${MAX_PHOTO_MB} MB`;
    if (err.code === 'LIMIT_UNEXPECTED_FILE') message = `You can upload at most ${MAX_PHOTOS} photos`;
    res.status(400).json({ message });
  });
};

module.exports = { uploadImages, UPLOAD_DIR };
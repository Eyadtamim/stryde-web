const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const ALLOWED_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
  'image/gif': '.gif',
};

fs.mkdirSync(env.uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, done) => done(null, env.uploadDir),
  filename: (req, file, done) => {
    const base = path
      .basename(file.originalname, path.extname(file.originalname))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    const suffix = crypto.randomBytes(6).toString('hex');
    done(null, `${base || 'product'}-${Date.now()}-${suffix}${ALLOWED_MIME[file.mimetype]}`);
  },
});

const productImageUpload = multer({
  storage,
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (req, file, done) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      return done(ApiError.badRequest('Only JPEG, PNG, WebP, AVIF or GIF images are allowed'));
    }
    return done(null, true);
  },
});

module.exports = { productImageUpload };

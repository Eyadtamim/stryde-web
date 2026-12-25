const router = require('express').Router();
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { productImageUpload } = require('../middleware/upload');
const controller = require('../controllers/upload.controller');

router.post(
  '/product-image',
  requireAuth,
  requireAdmin,
  productImageUpload.single('image'),
  controller.uploadProductImage,
);

module.exports = router;

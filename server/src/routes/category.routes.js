const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const controller = require('../controllers/category.controller');

router.get('/', controller.listCategories);

router.post(
  '/',
  requireAuth,
  requireAdmin,
  [body('title').trim().notEmpty().withMessage('Title is required')],
  validate,
  controller.createCategory,
);

router.patch(
  '/:slug',
  requireAuth,
  requireAdmin,
  [body('title').optional().trim().notEmpty(), body('order').optional().isInt()],
  validate,
  controller.updateCategory,
);

module.exports = router;

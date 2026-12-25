const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth, requireAdmin, optionalAuth } = require('../middleware/auth');
const controller = require('../controllers/product.controller');

const productRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('type').isIn(['Sneakers', 'Running', 'Apparel']).withMessage('Type must be Sneakers, Running or Apparel'),
  body('gender').isIn(['Women', 'Men', 'Kids']).withMessage('Gender must be Women, Men or Kids'),
  body('sizes').optional().isArray().withMessage('Sizes must be an array'),
  body('images').optional().isArray().withMessage('Images must be an array'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be zero or more'),
];

const updateRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('type').optional().isIn(['Sneakers', 'Running', 'Apparel']),
  body('gender').optional().isIn(['Women', 'Men', 'Kids']),
  body('stock').optional().isInt({ min: 0 }),
];

router.get('/', optionalAuth, controller.listProducts);
router.get('/:slug', optionalAuth, controller.getProduct);

router.post('/', requireAuth, requireAdmin, productRules, validate, controller.createProduct);
router.patch('/:slug', requireAuth, requireAdmin, updateRules, validate, controller.updateProduct);
router.delete('/:slug', requireAuth, requireAdmin, controller.deleteProduct);

module.exports = router;

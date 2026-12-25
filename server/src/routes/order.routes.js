const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth, requireAdmin, optionalAuth } = require('../middleware/auth');
const controller = require('../controllers/order.controller');

const orderRules = [
  body('items').isArray({ min: 1 }).withMessage('Your bag is empty'),
  body('items.*.productId').trim().notEmpty().withMessage('Each item needs a productId'),
  body('items.*.size').trim().notEmpty().withMessage('Each item needs a size'),
  body('items.*.qty').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10'),
  body('shipping.email').trim().isEmail().withMessage('A valid email is required'),
  body('shipping.firstName').trim().notEmpty().withMessage('First name is required'),
  body('shipping.lastName').trim().notEmpty().withMessage('Last name is required'),
  body('shipping.phone').trim().notEmpty().withMessage('Phone is required'),
  body('shipping.street').trim().notEmpty().withMessage('Street is required'),
  body('shipping.city').trim().notEmpty().withMessage('City is required'),
  body('shipping.postalCode').trim().notEmpty().withMessage('Postal code is required'),
  body('shipping.country').trim().notEmpty().withMessage('Country is required'),
  body('payment.method').isIn(['card', 'paypal', 'applepay']).withMessage('Unsupported payment method'),
];

router.post('/', optionalAuth, orderRules, validate, controller.createOrder);
router.get('/', requireAuth, controller.listMyOrders);
router.get('/admin/all', requireAuth, requireAdmin, controller.listAllOrders);
router.get('/:orderNumber', optionalAuth, controller.getOrder);
router.patch(
  '/:orderNumber/status',
  requireAuth,
  requireAdmin,
  [
    body('status')
      .isIn(['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'])
      .withMessage('Unsupported status'),
    body('notes').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  controller.updateOrderStatus,
);

module.exports = router;

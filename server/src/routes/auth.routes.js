const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimit');
const { requireAuth } = require('../middleware/auth');
const controller = require('../controllers/auth.controller');

const emailRule = body('email').trim().isEmail().withMessage('Enter a valid email address');
const passwordRule = body('password').isLength({ min: 8 }).withMessage('Use at least 8 characters');

router.post(
  '/register',
  authLimiter,
  [
    body('firstName').trim().notEmpty().withMessage('First name is required').isLength({ max: 60 }),
    body('lastName').trim().notEmpty().withMessage('Last name is required').isLength({ max: 60 }),
    emailRule,
    passwordRule,
  ],
  validate,
  controller.register,
);

router.post('/login', authLimiter, [emailRule, body('password').notEmpty().withMessage('Password is required')], validate, controller.login);

router.get('/me', requireAuth, controller.me);

router.patch(
  '/me',
  requireAuth,
  [
    body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty').isLength({ max: 60 }),
    body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty').isLength({ max: 60 }),
    body('phone').optional().trim().isLength({ max: 30 }),
    body('dob').optional().trim().isLength({ max: 10 }),
    body('country').optional().trim().isLength({ max: 60 }),
  ],
  validate,
  controller.updateMe,
);

router.post('/google', authLimiter, [body('accessToken').trim().notEmpty().withMessage('accessToken is required')], validate, controller.googleSignIn);

router.post(
  '/google-demo',
  authLimiter,
  [
    emailRule,
    body('firstName').optional().trim().isLength({ max: 60 }),
    body('lastName').optional().trim().isLength({ max: 60 }),
  ],
  validate,
  controller.googleDemoSignIn,
);

router.post('/forgot-password', authLimiter, [emailRule], validate, controller.forgotPassword);

router.post(
  '/reset-password',
  authLimiter,
  [emailRule, body('code').trim().notEmpty().withMessage('Reset code is required'), passwordRule],
  validate,
  controller.resetPassword,
);

module.exports = router;

const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const controller = require('../controllers/cart.controller');

const itemsRule = [body('items').isArray().withMessage('items must be an array')];

router.use(requireAuth);

router.get('/', controller.getCart);
router.put('/', itemsRule, validate, controller.replaceCart);
router.post('/merge', itemsRule, validate, controller.mergeCart);
router.delete('/', controller.clearCart);

module.exports = router;

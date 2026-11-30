// BackEnd/src/modules/subscription/subscription.routes.js

const router = require('express').Router();
const auth = require('../../middleware/auth');
const controller = require('./subscription.controller');

router.use(auth);

router.get('/', controller.getStatus);
router.post('/order', controller.createOrder);
router.post('/verify', controller.verifyPayment);
router.post('/boost/:adId', controller.boostAd);

module.exports = router;
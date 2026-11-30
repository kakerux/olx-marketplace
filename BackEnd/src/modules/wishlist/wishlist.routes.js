const router = require('express').Router();
const auth = require('../../middleware/auth');
const controller = require('./wishlist.controller');

router.get('/', auth, controller.getWishlist);
router.post('/:adId', auth, controller.toggleWishlist);
router.delete('/', auth, controller.clearWishlist);

module.exports = router;
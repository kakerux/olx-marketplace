const router = require('express').Router();
const auth = require('../../middleware/auth');
const { uploadImages } = require('../../middleware/upload');
const controller = require('./ads.controller');
const {requireActiveUser} = require('../../middleware/roles')
 
// PUBLIC : anyone can look at ads 
router.get('/', controller.list);
router.get('/search', controller.search);
router.get('/facets', controller.facets);
router.get('/counts', controller.counts);

router.get('/mine', auth, controller.getMine);

router.get('/:id', controller.getOne); 


// logged-in users only 
router.get('/:id/phone', auth, requireActiveUser , controller.getPhone);
router.post('/suggest', auth, requireActiveUser , controller.suggest);
router.post('/', auth,requireActiveUser , uploadImages, controller.createAd);
router.patch('/:id/sold', auth, requireActiveUser, controller.markSold);
router.delete('/:id', auth, controller.deleteAd);
 
module.exports = router;
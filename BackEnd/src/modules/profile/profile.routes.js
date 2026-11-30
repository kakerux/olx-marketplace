// BackEnd/src/modules/profile/profile.routes.js

const router = require('express').Router();
const auth = require('../../middleware/auth');
const { requireActiveUser } = require('../../middleware/roles');
const controller = require('./profile.controller');

router.use(auth);

router.get('/', controller.getProfile);
router.patch('/', requireActiveUser, controller.updateProfile);

module.exports = router;
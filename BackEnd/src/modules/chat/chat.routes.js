// BackEnd/src/modules/chat/chat.routes.js
//
// In your main server file add:
//   app.use('/chat', require('./modules/chat/chat.routes'));
//
// Every chat route needs a login, so the auth middleware guards the whole router.

const router = require('express').Router();
const auth = require('../../middleware/auth');
const controller = require('./chat.controller');
const {requireActiveUser} = require('../../middleware/roles')

router.use(auth , requireActiveUser);


router.get('/unread', controller.unread);
router.get('/conversations', controller.list);
router.post('/conversations', controller.start);
router.get('/conversations/:id/messages', controller.messages);
router.post('/conversations/:id/messages', controller.send);
router.patch('/conversations/:id/important', controller.important);

module.exports = router;
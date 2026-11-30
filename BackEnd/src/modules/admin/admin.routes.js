// BackEnd/src/modules/admin/admin.routes.js
//
// In your main server file add:
//   app.use('/admin', require('./modules/admin/admin.routes'));
//
// auth checks the login token; requireRole then checks the person's role in the database.
//   moderators:  dashboard numbers and ads
//   admins only: users and roles

const router = require('express').Router();
const auth = require('../../middleware/auth');
const { requireRole } = require('../../middleware/roles');
const controller = require('./admin.controller');

const staff = requireRole('admin', 'moderator');
const adminsOnly = requireRole('admin');

router.use(auth);

router.get('/stats', staff, controller.stats);

router.get('/ads', staff, controller.listAds);
router.patch('/ads/:id/status', staff, controller.setAdStatus);
router.delete('/ads/:id', staff, controller.deleteAd);

router.get('/users', adminsOnly, controller.listUsers);
router.patch('/users/:id/status', adminsOnly, controller.setUserStatus);
router.patch('/users/:id/role', adminsOnly, controller.setUserRole);

module.exports = router;
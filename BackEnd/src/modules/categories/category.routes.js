// backend/src/modules/categories/category.routes.js
//
// In app.js / index.js, mount it with:
//   app.use('/categories', require('./modules/categories/category.routes'));

const router = require('express').Router();
const controller = require('./category.controller');

router.get('/', controller.getTree);
router.get('/:id/subcategories', controller.getSubcategories);
router.get('/:id/fields', controller.getFormFields);

module.exports = router;
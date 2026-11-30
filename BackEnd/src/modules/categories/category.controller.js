// backend/src/modules/categories/category.controller.js

const mongoose = require('mongoose');
const Category = require('./category.model');

// GET /categories
// The full tree for the home page menu and the "post ad" category picker.
exports.getTree = async (req, res) => {
  try {
    const tree = await Category.getTree();
    res.json(tree);
  } catch (err) {
    console.error('getTree error:', err);
    res.status(500).json({ message: 'Could not load categories' });
  }
};

// GET /categories/:id/subcategories
// Direct children only: the "choose a subcategory" step when posting an ad.
exports.getSubcategories = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid category id' });
    }

    const subcategories = await Category.find({ parent: id, active: true }).sort({ _id: 1 });
    res.json(subcategories);
  } catch (err) {
    console.error('getSubcategories error:', err);
    res.status(500).json({ message: 'Could not load subcategories' });
  }
};

// GET /categories/:id/fields
// The extra fields the post-ad form needs: this category's fields plus its parents' fields.
exports.getFormFields = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid category id' });
    }

    const category = await Category.findById(id);
    if (!category) return res.status(404).json({ message: 'Category not found' });

    const parents = await Category.find({ _id: { $in: category.ancestors } });
    // keep top-down order: the parents list comes back in any order, so sort by ancestors
    const ordered = category.ancestors
      .map((aid) => parents.find((p) => String(p._id) === String(aid)))
      .filter(Boolean);

    const fields = [...ordered, category].flatMap((c) => c.extraFields);
    res.json(fields);
  } catch (err) {
    console.error('getFormFields error:', err);
    res.status(500).json({ message: 'Could not load category fields' });
  }
};
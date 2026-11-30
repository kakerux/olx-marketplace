// backend/src/modules/categories/category.model.js
//
// ONE model for categories AND subcategories.
// A top-level category has parent = null; a subcategory points to its parent.
// The helper functions at the bottom live here so the controller (and later the
// ads controller) can reuse them without a separate service file.

const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },

    // null -> top-level (Bikes) | set -> subcategory (Scooters has parent = Bikes)
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },

    // every category above this one, top down: Electric Scooters -> [Bikes, Scooters]
    ancestors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],

    // extra fields an ad in this category must fill in (engine cc, bedrooms, ...)
    extraFields: [
      {
        name: { type: String, required: true },
        label: { type: String, required: true },
        type: { type: String, enum: ['text', 'number', 'select'], default: 'text' },
        options: [String], // only used when type is 'select'
        required: { type: Boolean, default: false },
      },
    ],

    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ parent: 1 });
categorySchema.index({ ancestors: 1 });

// ---------- helpers ----------

// Whole tree for the menu: [{ name: 'Bikes', children: [{ name: 'Scooters', children: [] }] }]
// Sorted by _id, so categories come out in the order the seed file created them.
categorySchema.statics.getTree = async function () {
  const all = await this.find({ active: true }).sort({ _id: 1 }).lean();

  const byId = new Map(all.map((c) => [String(c._id), { ...c, children: [] }]));
  const roots = [];

  for (const cat of byId.values()) {
    const parentNode = cat.parent && byId.get(String(cat.parent));
    if (parentNode) parentNode.children.push(cat);
    else roots.push(cat);
  }
  return roots;
}; 

// IDs of a category AND everything under it, found by slug.
// Use in ad search: Ad.find({ category: { $in: ids } })
// Returns null if the slug doesn't exist.
categorySchema.statics.getDescendantIds = async function (slug) {
  const category = await this.findOne({ slug, active: true });
  if (!category) return null;

  const descendants = await this.find({ ancestors: category._id, active: true }).select('_id');
  return [category._id, ...descendants.map((d) => d._id)];
};

module.exports = mongoose.model('Category', categorySchema);
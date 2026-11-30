// backend/src/modules/categories/category.seed.js
//
// Creates the top-level categories and their subcategories.
// Safe to run more than once: anything that already exists is skipped.
//
// Run once from the backend folder:
//   node src/modules/categories/category.seed.js

const mongoose = require('mongoose');
const Category = require('./category.model');

// [top-level name, [subcategory names]]
const CATEGORY_TREE = [
  ['Cars', []],
  ['Bikes', ['Motorcycles', 'Scooters', 'Spare Parts', 'Bicycles']],
  ['Properties', [
    'For Sale: Houses & Apartments',
    'For Rent: Houses & Apartments',
    'Lands & Plots',
    'For Sale: New Projects & Properties',
    'For Rent: Shops & Offices',
    'For Sale: Shops & Offices',
    'PG & Guest Houses',
  ]],
  ['Mobiles', ['Mobile Phones', 'Accessories', 'Tablets']],
  ['Commercial Vehicles & Spares', ['Commercial & Other Vehicles', 'Spare Parts']],
  ['Jobs', [
    'Data entry & Back office',
    'Sales & Marketing',
    'BPO & Telecaller',
    'Driver',
    'Office Assistant',
    'Delivery & Collection',
    'Teacher',
    'Cook',
    'Receptionist & Front office' , 
    'Operator & Technician' , 
    'IT Engineer & Developer' ,
    'Hotel & Travel Executive' ,
    'Accountant' ,
    'Warehouse Staff' ,
    'Designer' , 
    'Security Guards' , 
    'Other Jobs'
  ]],
  ['Furniture', ['Sofa & Dining', 'Beds & Wardrobes', 'Home Decor & Garden', 'Kids Furniture', 'Other Household Items']],
  ['Fashion', ['Men', 'Women', 'Kids']],
  ['Pets', ['Fishes & Aquarium', 'Pet Food & Accessories', 'Dogs', 'Other Pets']],
  ['Books, Sports & Hobbies', ['Books', 'Gym & Fitness', 'Musical Instruments', 'Sports Equipment', 'Other Hobbies']],
  ['Services', [
    'Education & Classes',
    'Tours & Travel',
    'Electronics Repair & Services',
    'Health & Beauty',
    'Home Renovation & Repair',
    'Cleaning & Pest Control',
    'Legal & Documentation Services',
    'Packers & Movers',
    'Other Services',
  ]],
  ['Electronics & Appliances' , [
    'TVs, Video - Audio' , 
    'Kitchen & Other Appliances' , 
    'Computers & Laptops' ,
    'Cameras & Lenses' , 
    'Games & Entertainment' , 
    'Fridges' ,
    'Computer Accessories' ,
    'Hard Disks , Printers & Monitors' ,
    'ACs' ,
    'Washing Machines',
  ]]
];

// "Spare Parts" appears under two parents, so the slug includes the parent's slug
// (e.g. "bikes-spare-parts" and "commercial-vehicles-spares-spare-parts").
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Create the category if its slug isn't in the database yet; return it either way.
async function upsertCategory({ name, slug, parent }) {
  const existing = await Category.findOne({ slug });
  if (existing) return existing;

  const ancestors = parent ? [...parent.ancestors, parent._id] : [];
  return Category.create({
    name,
    slug,
    parent: parent ? parent._id : null,
    ancestors,
    extraFields: [], // add the ad form fields later, per category
  });
}

// Where the connection string can come from, in this order:
//   1. typed after the command:  node category.seed.js "mongodb://..."
//   2. your config/db.js, if it exports connectDb
//   3. an environment variable / .env file (any of the names below)
const URI_NAMES = ['MONGO_URI', 'MONGODB_URI', 'MONGO_URL', 'MONGODB_URL', 'DB_URL', 'DB_URI', 'DATABASE_URL'];

async function connect() {
  if (process.argv[2]) return mongoose.connect(process.argv[2]);

  let connectDb;
  try {
    ({ connectDb } = require('../../config/db'));
  } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND') throw err;
  }
  if (connectDb) return connectDb();

  try { require('dotenv').config(); } catch (err) { /* dotenv not installed, that's fine */ }
  const uri = URI_NAMES.map((name) => process.env[name]).find(Boolean);
  if (!uri) {
    throw new Error(
      'No connection string found. Pass it after the command, e.g.\n' +
      '  node src/modules/categories/category.seed.js "mongodb://127.0.0.1:27017/olx"\n' +
      'or put one of these in your .env file: ' + URI_NAMES.join(', ')
    );
  }
  await mongoose.connect(uri);
}

async function seed() {
  await connect();
  console.log('Connected to database:', mongoose.connection.name);

  let created = 0;
  for (const [parentName, childNames] of CATEGORY_TREE) {
    const parent = await upsertCategory({
      name: parentName,
      slug: slugify(parentName),
      parent: null,
    });

    for (const childName of childNames) {
      const child = await upsertCategory({
        name: childName,
        slug: `${parent.slug}-${slugify(childName)}`,
        parent,
      });
      if (child.isNew) created++;
    }
  }

  const total = await Category.countDocuments();
  console.log(`Seed complete. ${total} categories in the database.`);
  await mongoose.disconnect();
}

if (require.main === module) {
  seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { CATEGORY_TREE, seed };
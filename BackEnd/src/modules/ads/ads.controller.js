// BackEnd/src/modules/ads/ads.controller.js

const fs = require('fs');
const mongoose = require('mongoose');
const Ad = require('./ad.model');
const Category = require('../categories/category.model');
const findUserModel = require('../../utils/findUserModel');
const { getEffectivePlan } = require('../../config/plans');
const path = require('path');
const {
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MIN_SIMILAR_ADS,
  REQUIRE_MODERATION,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
} = require('../../config/limits');

const CONDITIONS = ['new', 'used'];
const CONDITION_LABEL = { new: 'New', used: 'Used' };

// ---------- helpers ----------

function getUserId(req) {
  const user = req.user || {};
  const key = Object.keys(user).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? user[key] : undefined;
}

const visibleStatuses = () => (REQUIRE_MODERATION ? ['active'] : ['active', 'pending']);

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function removeFiles(files = []) {
  for (const f of files) fs.unlink(f.path, () => {});
}

async function loadLeafCategory(categoryId) {
  if (!mongoose.isValidObjectId(categoryId)) return { error: 'Please choose a category' };

  const category = await Category.findOne({ _id: categoryId, active: true });
  if (!category) return { error: 'Category not found' };

  const hasChildren = await Category.exists({ parent: category._id, active: true });
  if (hasChildren) return { error: 'Please choose a more specific subcategory' };

  return { category };
}

async function getAncestors(category) {
  const parents = await Category.find({ _id: { $in: category.ancestors } });
  return category.ancestors
    .map((id) => parents.find((p) => String(p._id) === String(id)))
    .filter(Boolean);
}

async function getFieldChain(category) {
  const parents = await getAncestors(category);
  return [...parents, category].flatMap((c) => c.extraFields);
}

function parseAttributes(raw) {
  if (!raw) return {};
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch (err) {
    return null;
  }
}

function cleanAttributes(fields, attrs) {
  const clean = {};
  for (const f of fields) {
    const raw = attrs[f.name];
    const empty = raw === undefined || raw === null || String(raw).trim() === '';

    if (empty) {
      if (f.required) return { error: `${f.label} is required` };
      continue;
    }
    if (f.type === 'number') {
      const n = Number(raw);
      if (!Number.isFinite(n)) return { error: `${f.label} must be a number` };
      clean[f.name] = n;
    } else if (f.type === 'select') {
      if (!f.options.includes(String(raw))) return { error: `${f.label} has an invalid choice` };
      clean[f.name] = String(raw);
    } else {
      clean[f.name] = String(raw).trim().slice(0, 200);
    }
  }
  return { clean };
}

const percentile = (sorted, p) => sorted[Math.floor((sorted.length - 1) * p)];

function roundPrice(n) {
  const step = n >= 10000 ? 500 : n >= 1000 ? 100 : 10;
  return Math.round(n / step) * step;
}

// ---------- POST /ads ----------
exports.createAd = async (req, res) => {
  const files = req.files || [];
  const fail = (message) => {
    removeFiles(files);
    return res.status(400).json({ message });
  };

  try {
    const sellerId = getUserId(req);
    if (!sellerId) {
      removeFiles(files);
      return res.status(401).json({ message: 'Please log in again' });
    }

    const User = findUserModel();
    if (User) {
      const seller = await User.findById(sellerId).select('plan planExpiresAt').lean();
      const plan = getEffectivePlan(seller);
      const activeCount = await Ad.countDocuments({
        seller: sellerId,
        status: { $in: ['active', 'pending'] },
      });
      if (activeCount >= plan.maxAds) {
        removeFiles(files);
        return res.status(403).json({
          message: `Your ${plan.name} plan allows up to ${plan.maxAds} active ads. Upgrade in Membership to post more.`,
        });
      }
    }

    const { title = '', description = '', condition, location = '', categoryId } = req.body;
    const price = Number(req.body.price);
    const cleanPhone = String(req.body.phone || '').trim();

    if (title.trim().length < 5) return fail('Title must be at least 5 characters');
    if (title.trim().length > MAX_TITLE_LENGTH) return fail(`Title must be under ${MAX_TITLE_LENGTH} characters`);
    if (description.trim().length < 10) return fail('Description must be at least 10 characters');
    if (description.trim().length > MAX_DESCRIPTION_LENGTH) return fail('Description is too long');
    if (!Number.isFinite(price) || price < 0) return fail('Please enter a valid price');
    if (!CONDITIONS.includes(condition)) return fail('Please choose New or Used');
    if (!location.trim()) return fail('Please enter a location');
    if (cleanPhone && !/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
      return fail('Please enter a valid phone number');
    }
    if (files.length === 0) return fail('Please add at least one photo');

    const { category, error } = await loadLeafCategory(categoryId);
    if (error) return fail(error);

    const attrs = parseAttributes(req.body.attributes);
    if (!attrs) return fail('Category details are not valid');

    const fields = await getFieldChain(category);
    const cleaned = cleanAttributes(fields, attrs);
    if (cleaned.error) return fail(cleaned.error);

    const ad = await Ad.create({
      seller: sellerId,
      category: category._id,
      title: title.trim(),
      description: description.trim(),
      price,
      condition,
      location: location.trim(),
      images: files.map((f) => `/uploads/${f.filename}`),
      attributes: cleaned.clean,
      status: REQUIRE_MODERATION ? 'pending' : 'active',
    });

    // Save optional phone number on the seller's User document so all their ads can use it
    if (cleanPhone && User) {
      await User.updateOne(
        { _id: sellerId },
        { $set: { phone: cleanPhone } },
        { strict: false }
      );
    }

    res.status(201).json({
      message: REQUIRE_MODERATION ? 'Your ad has been submitted for review.' : 'Your ad is now live.',
      adId: ad._id,
    });
  } catch (err) {
    console.error('createAd error:', err);
    removeFiles(files);
    res.status(500).json({ message: 'Could not post your ad. Please try again.' });
  }
};

// ---------- POST /ads/suggest ----------
exports.suggest = async (req, res) => {
  try {
    const { title = '', condition, location = '', photoCount = 0 } = req.body;
    const attrs = parseAttributes(req.body.attributes) || {};

    const { category, error } = await loadLeafCategory(req.body.categoryId);
    if (error) return res.status(400).json({ message: error });

    const fields = await getFieldChain(category);
    const label = CONDITION_LABEL[condition] || '';

    const filter = { category: category._id, status: { $in: visibleStatuses() } };
    if (CONDITIONS.includes(condition)) filter.condition = condition;
    const similar = await Ad.find(filter).select('price').limit(200).lean();

    let price = null;
    if (similar.length >= MIN_SIMILAR_ADS) {
      const prices = similar.map((a) => a.price).sort((a, b) => a - b);
      price = {
        min: roundPrice(percentile(prices, 0.25)),
        max: roundPrice(percentile(prices, 0.75)),
        sampleSize: prices.length,
      };
    }

    const filled = fields
      .map((f) => ({ label: f.label, value: attrs[f.name] }))
      .filter((d) => d.value !== undefined && String(d.value).trim() !== '');

    let suggestedTitle = null;
    if (title.trim().split(/\s+/).filter(Boolean).length < 3 && (label || filled.length)) {
      const head = [label, category.name].filter(Boolean).join(' ');
      const tail = filled.slice(0, 3).map((d) => d.value);
      suggestedTitle = [head, ...tail].join(', ').slice(0, MAX_TITLE_LENGTH);
    }

    const lines = [
      `${label ? label + ' ' : ''}${category.name} for sale${location.trim() ? ' in ' + location.trim() : ''}.`,
      ...filled.map((d) => `${d.label}: ${d.value}`),
      'Message me in chat to ask questions or arrange a time to see it.',
    ];

    const photoTip =
      Number(photoCount) < 3
        ? 'Add at least 3 clear photos from different angles. Ads with more photos get more replies.'
        : 'Add a close-up of any scratches or damage so buyers know what to expect.';

    res.json({ price, title: suggestedTitle, description: lines.join('\n'), photoTip });
  } catch (err) {
    console.error('suggest error:', err);
    res.status(500).json({ message: 'Could not get suggestions' });
  }
};

// ---------- filters shared by GET /ads and GET /ads/search ----------

const SORTS = {
  newest: { promotedUntil: -1, createdAt: -1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
};
const sortFor = (name) => (Object.hasOwn(SORTS, name) ? SORTS[name] : SORTS.newest);
const LIST_FIELDS = 'title price images location condition createdAt promotedUntil category';
const pageSize = (value) => Math.min(Math.max(parseInt(value, 10) || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
const toNumber = (value) => (value === undefined || value === '' ? NaN : Number(value));

async function buildFilter(query) {
  const filter = { status: { $in: visibleStatuses() } };

  if (query.category) {
    const ids = await Category.getDescendantIds(String(query.category));
    if (!ids) return null;
    filter.category = { $in: ids };
  }

  const location = String(query.location || '').trim();
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');

  const words = String(query.q || '').trim().split(/\s+/).filter(Boolean).slice(0, 6);
  if (words.length) {
    filter.$and = words.map((w) => {
      const rx = new RegExp(escapeRegex(w), 'i');
      return { $or: [{ title: rx }, { description: rx }] };
    });
  }

  let min = toNumber(query.minPrice);
  let max = toNumber(query.maxPrice);
  if (min >= 0 && max >= 0 && min > max) [min, max] = [max, min];
  if (min >= 0) filter.price = { ...filter.price, $gte: min };
  if (max >= 0) filter.price = { ...filter.price, $lte: max };

  if (CONDITIONS.includes(query.condition)) filter.condition = query.condition;

  const days = parseInt(query.within, 10);
  if (days > 0 && days <= 365) filter.createdAt = { $gte: new Date(Date.now() - days * 86400000) };

  if (mongoose.isValidObjectId(query.exclude)) filter._id = { $ne: query.exclude };

  return filter;
}

// ---------- GET /ads ----------
exports.list = async (req, res) => {
  try {
    const filter = await buildFilter(req.query);
    if (!filter) return res.json([]);

    const ads = await Ad.find(filter)
      .sort(sortFor(req.query.sort))
      .limit(pageSize(req.query.limit))
      .select(LIST_FIELDS)
      .populate('category', 'name slug')
      .lean();

    res.json(ads);
  } catch (err) {
    console.error('list error:', err);
    res.status(500).json({ message: 'Could not load ads' });
  }
};

// ---------- GET /ads/search ----------
exports.search = async (req, res) => {
  try {
    const limit = pageSize(req.query.limit);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const filter = await buildFilter(req.query);
    if (!filter) return res.json({ ads: [], total: 0, page: 1, pages: 1 });

    const [ads, total] = await Promise.all([
      Ad.find(filter)
        .sort(sortFor(req.query.sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .select(LIST_FIELDS)
        .populate('category', 'name slug')
        .lean(),
      Ad.countDocuments(filter),
    ]);

    res.json({ ads, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    console.error('search error:', err);
    res.status(500).json({ message: 'Could not search ads' });
  }
};

// ---------- GET /ads/facets ----------
const titleCase = (text) =>
  text === text.toLowerCase() || text === text.toUpperCase()
    ? text.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
    : text;

exports.facets = async (req, res) => {
  try {
    const base = { ...req.query, exclude: undefined, page: undefined };
    const [categoryFilter, placeFilter] = await Promise.all([
      buildFilter({ ...base, category: undefined }),
      buildFilter({ ...base, location: undefined }),
    ]);

    const [categoryRows, placeRows] = await Promise.all([
      Ad.aggregate([{ $match: categoryFilter }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
      placeFilter
        ? Ad.aggregate([
            { $match: placeFilter },
            { $addFields: { place: { $trim: { input: { $arrayElemAt: [{ $split: ['$location', ','] }, -1] } } } } },
            { $match: { place: { $ne: '' } } },
            { $group: { _id: { $toLower: '$place' }, name: { $first: '$place' }, n: { $sum: 1 } } },
            { $sort: { n: -1, _id: 1 } },
            { $limit: 40 },
          ])
        : [],
    ]);

    res.json({
      categories: Object.fromEntries(categoryRows.map((r) => [String(r._id), r.n])),
      locations: placeRows.map((r) => ({ name: titleCase(r.name), count: r.n })),
    });
  } catch (err) {
    console.error('facets error:', err);
    res.status(500).json({ message: 'Could not load the filter counts' });
  }
};

// ---------- GET /ads/:id ----------
const detailStatuses = () => [...visibleStatuses(), 'sold'];

const sellerName = (user) =>
  user?.name ?? user?.Name ?? user?.fullName ?? user?.username ?? 'Seller';

exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Ad not found' });

    const ad = await Ad.findOne({ _id: id, status: { $in: detailStatuses() } })
      .populate('category')
      .lean();
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    const category = ad.category || null;
    const parents = category ? await getAncestors(category) : [];
    const fields = category ? [...parents, category].flatMap((c) => c.extraFields) : [];
    const attrs = ad.attributes || {};
    const details = fields
      .filter((f) => attrs[f.name] !== undefined && String(attrs[f.name]).trim() !== '')
      .map((f) => ({ label: f.label, value: String(attrs[f.name]) }));

    const User = findUserModel();
    const seller = User
      ? await User.findById(ad.seller).select('name Name fullName username createdAt plan planExpiresAt').lean()
      : null;

    res.json({
      _id: ad._id,
      title: ad.title,
      description: ad.description,
      price: ad.price,
      condition: ad.condition,
      location: ad.location,
      images: ad.images || [],
      status: ad.status,
      createdAt: ad.createdAt,
      promotedUntil: ad.promotedUntil || null,
      category: category ? { _id: category._id, name: category.name, slug: category.slug } : null,
      breadcrumb: [...parents, ...(category ? [category] : [])].map((c) => ({ name: c.name, slug: c.slug })),
      details,
      seller: {
        _id: ad.seller,
        name: sellerName(seller),
        memberSince: seller?.createdAt || null,
        badge: getEffectivePlan(seller).badge,
      },
    });
  } catch (err) {
    console.error('getOne error:', err);
    res.status(500).json({ message: 'Could not load this ad' });
  }
};

// ---------- GET /ads/:id/phone ----------
// Requires login + active Pro or Business membership
exports.getPhone = async (req, res) => {
  try {
    const buyerId = getUserId(req);
    if (!buyerId) return res.status(401).json({ message: 'Please log in first.' });

    const User = findUserModel();

    if (User) {
      const buyer = await User.findById(buyerId).select('plan planExpiresAt').lean();
      const buyerPlan = getEffectivePlan(buyer);
      if (buyerPlan.id === 'free') {
        return res.status(403).json({
          message: 'Upgrade to Pro or Business membership to view seller phone numbers and call directly.',
          code: 'subscription-required',
        });
      }
    }

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Ad not found' });

    const ad = await Ad.findOne({ _id: id, status: { $in: detailStatuses() } }).select('seller').lean();
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    const seller = User ? await User.findById(ad.seller).lean() : null;

    if (seller?.showPhone === false) {
      return res.status(403).json({ message: 'The seller prefers to be contacted through chat.' });
    }
    const phone = seller && (seller.phone ?? seller.Phone ?? seller.mobile ?? seller.phoneNumber);
    if (!phone) {
      return res.status(404).json({ message: "The seller hasn't added a phone number. Use chat instead." });
    }

    res.json({ phone: String(phone) });
  } catch (err) {
    console.error('getPhone error:', err);
    res.status(500).json({ message: 'Could not load the phone number' });
  }
};

// ---------- GET /ads/counts ----------
exports.counts = async (req, res) => {
  try {
    const rows = await Ad.aggregate([
      { $match: { status: { $in: visibleStatuses() } } },
      { $group: { _id: '$category', n: { $sum: 1 } } },
    ]);
    res.json(Object.fromEntries(rows.map((r) => [String(r._id), r.n])));
  } catch (err) {
    console.error('counts error:', err);
    res.status(500).json({ message: 'Could not load ad counts' });
  }
};

function deleteStoredImages(images = []) {
  for (const img of images) {
    const filename = path.basename(String(img || ''));
    if (!filename) continue;
    fs.unlink(path.join(process.cwd(), 'uploads', filename), () => {});
    fs.unlink(path.join(process.cwd(), 'public', 'uploads', filename), () => {});
  }
}

// ---------- GET /ads/mine ----------
// Returns all ads belonging to the logged-in seller (active, pending, sold, rejected)
exports.getMine = async (req, res) => {
  try {
    const sellerId = getUserId(req);
    if (!sellerId) return res.status(401).json({ message: 'Please log in again' });

    const ads = await Ad.find({ seller: sellerId })
      .sort({ createdAt: -1 })
      .populate('category', 'name slug')
      .lean();

    res.json(ads);
  } catch (err) {
    console.error('getMine error:', err);
    res.status(500).json({ message: 'Could not load your ads' });
  }
};

// ---------- PATCH /ads/:id/sold ----------
exports.markSold = async (req, res) => {
  try {
    const sellerId = getUserId(req);
    if (!sellerId) return res.status(401).json({ message: 'Please log in again' });

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Ad not found' });

    const ad = await Ad.findById(id);
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    if (String(ad.seller) !== String(sellerId)) {
      return res.status(403).json({ message: 'You can only update your own ads.' });
    }
    if (ad.status === 'sold') {
      return res.status(400).json({ message: 'This ad is already marked as sold.' });
    }
    if (ad.status === 'rejected') {
      return res.status(400).json({ message: 'Rejected ads cannot be marked as sold.' });
    }

    ad.status = 'sold';
    ad.promotedUntil = null;
    await ad.save();

    res.json({ message: 'Ad marked as sold.', status: ad.status });
  } catch (err) {
    console.error('markSold error:', err);
    res.status(500).json({ message: 'Could not mark this ad as sold' });
  }
};

// ---------- DELETE /ads/:id ----------
exports.deleteAd = async (req, res) => {
  try {
    const sellerId = getUserId(req);
    if (!sellerId) return res.status(401).json({ message: 'Please log in again' });

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Ad not found' });

    const ad = await Ad.findById(id);
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    if (String(ad.seller) !== String(sellerId)) {
      return res.status(403).json({ message: 'You can only delete your own ads.' });
    }

    const images = [...(ad.images || [])];
    await ad.deleteOne();
    deleteStoredImages(images);

    res.json({ message: 'Ad deleted.' });
  } catch (err) {
    console.error('deleteAd error:', err);
    res.status(500).json({ message: 'Could not delete this ad' });
  }
};
const mongoose = require('mongoose');
const Wishlist = require('./wishlist.model');
const Ad = require('../ads/ad.model');
const { REQUIRE_MODERATION } = require('../../config/limits');

const LIST_FIELDS = 'title price images location condition status createdAt promotedUntil category';
const visibleStatuses = () => (REQUIRE_MODERATION ? ['active', 'sold'] : ['active', 'pending', 'sold']);

function getUserId(req) {
  const user = req.user || {};
  const key = Object.keys(user).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? user[key] : undefined;
}

// ---------- GET /wishlist ----------
// Returns { ids: [...], ads: [...] } in a single call (most recently saved first)
exports.getWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: 'Please log in again' });

    const doc = await Wishlist.findOne({ user: userId })
      .populate({
        path: 'ads',
        match: { status: { $in: visibleStatuses() } },
        select: LIST_FIELDS,
        populate: { path: 'category', select: 'name slug' },
      })
      .lean();

    if (!doc) return res.json({ ids: [], ads: [] });

    // filter out any deleted/unavailable ads and show most recently saved first
    const ads = (doc.ads || []).filter(Boolean).reverse();
    const ids = ads.map((a) => String(a._id));

    res.json({ ids, ads });
  } catch (err) {
    console.error('getWishlist error:', err);
    res.status(500).json({ message: 'Could not load your wishlist' });
  }
};

// ---------- POST /wishlist/:adId ----------
// Toggles an ad in/out of the user's wishlist
exports.toggleWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: 'Please log in again' });

    const { adId } = req.params;
    if (!mongoose.isValidObjectId(adId)) {
      return res.status(400).json({ message: 'Invalid ad ID' });
    }

    const exists = await Ad.exists({ _id: adId });
    if (!exists) return res.status(404).json({ message: 'Ad not found' });

    let doc = await Wishlist.findOne({ user: userId });
    if (!doc) {
      doc = await Wishlist.create({ user: userId, ads: [adId] });
      return res.json({ saved: true, ids: [String(adId)] });
    }

    const index = doc.ads.findIndex((id) => String(id) === String(adId));
    let saved;
    if (index >= 0) {
      doc.ads.splice(index, 1);
      saved = false;
    } else {
      doc.ads.push(adId);
      saved = true;
    }

    await doc.save();
    res.json({ saved, ids: doc.ads.map(String) });
  } catch (err) {
    console.error('toggleWishlist error:', err);
    res.status(500).json({ message: 'Could not update wishlist' });
  }
};

// ---------- DELETE /wishlist ----------
// Clears all saved ads for the logged-in user
exports.clearWishlist = async (req, res) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ message: 'Please log in again' });

    await Wishlist.findOneAndUpdate({ user: userId }, { $set: { ads: [] } });
    res.json({ ids: [] });
  } catch (err) {
    console.error('clearWishlist error:', err);
    res.status(500).json({ message: 'Could not clear wishlist' });
  }
};
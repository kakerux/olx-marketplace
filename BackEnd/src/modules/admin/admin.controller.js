// BackEnd/src/modules/admin/admin.controller.js
//
// The admin panel's API. Every route needs a login AND a role (see admin.routes.js):
//   moderator: dashboard numbers, approve / reject / remove ads
//   admin:     everything a moderator can, plus users (suspend, ban, roles)
//
// Account state lives in the user's "accountStatus" field ('active', 'suspended', 'banned') and the role
// in "role" (or "Role"). Both are written with { strict: false }, so it works even if your user schema
// does not list these fields yet.

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Ad = require('../ads/ad.model');
const { Conversation } = require('../chat/chat.model');
const findUserModel = require('../../utils/findUserModel');
const { roleOfUser } = require('../../middleware/roles');
const { UPLOAD_DIR } = require('../../middleware/upload');
const { REQUIRE_MODERATION } = require('../../config/limits');

const DAY = 86400000;
const AD_STATUSES = ['pending', 'active', 'rejected', 'sold'];
const ACCOUNT_STATUSES = ['active', 'suspended', 'banned'];
const ROLES = ['user', 'moderator', 'admin'];
const MAX_REASON = 300;

// ---------- small helpers ----------

const sameId = (a, b) => String(a) === String(b);
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nameOf = (u) => u?.name ?? u?.Name ?? u?.fullName ?? u?.username ?? 'Unnamed';
const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));
const actorId = (req) => (mongoose.isValidObjectId(req.account?.id) ? req.account.id : undefined);
const reasonOf = (body) => String(body?.reason ?? '').trim().slice(0, MAX_REASON);
const createdAtOf = (id) => new mongoose.Types.ObjectId(String(id)).getTimestamp(); // every _id carries its creation time

function pageOf(query, defaultLimit = 20) {
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), 50);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  return { page, limit, skip: (page - 1) * limit };
}

const noUserModel = (res) => res.status(500).json({ message: 'The server could not find your User model.' });

// delete the photo files of an ad (only inside the uploads folder, whatever the stored path says)
function removeImages(images = []) {
  for (const p of images) {
    if (typeof p === 'string' && p.startsWith('/uploads/')) fs.unlink(path.join(UPLOAD_DIR, path.basename(p)), () => {});
  }
}

async function sellerNames(ids) {
  const User = findUserModel();
  if (!User || ids.length === 0) return new Map();
  const users = await User.find({ _id: { $in: ids } }).select('name Name fullName username email').lean();
  return new Map(users.map((u) => [String(u._id), { _id: String(u._id), name: nameOf(u), email: u.email || '' }]));
}

// ---------- GET /admin/stats ----------
// The dashboard numbers and two 14-day charts (new ads, new users).
exports.stats = async (req, res) => {
  try {
    const User = findUserModel();
    const now = Date.now();
    const since7 = new Date(now - 7 * DAY);
    const days = Array.from({ length: 14 }, (_, i) => new Date(now - (13 - i) * DAY).toISOString().slice(0, 10));
    const since14 = new Date(`${days[0]}T00:00:00.000Z`);
    const idSince = (date) => mongoose.Types.ObjectId.createFromTime(Math.floor(date.getTime() / 1000));
    const fill = (rows) => {
      const byDay = new Map(rows.map((r) => [r._id, r.n]));
      return days.map((date) => ({ date, count: byDay.get(date) || 0 }));
    };
    const perDay = (date) => ({ $dateToString: { format: '%Y-%m-%d', date } });
    const open = { strictQuery: false };

    const [adRows, adsLast7, adSeries, chats] = await Promise.all([
      Ad.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      Ad.countDocuments({ createdAt: { $gte: since7 } }),
      Ad.aggregate([{ $match: { createdAt: { $gte: since14 } } }, { $group: { _id: perDay('$createdAt'), n: { $sum: 1 } } }]),
      Conversation.countDocuments({}),
    ]);
    const byStatus = Object.fromEntries(adRows.map((r) => [r._id, r.n]));

    let users = null;
    let userSeries = [];
    if (User) {
      const [total, last7, suspended, banned, series] = await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ _id: { $gte: idSince(since7) } }),
        User.countDocuments({ accountStatus: 'suspended' }).setOptions(open),
        User.countDocuments({ accountStatus: 'banned' }).setOptions(open),
        User.aggregate([{ $match: { _id: { $gte: idSince(since14) } } }, { $group: { _id: perDay({ $toDate: '$_id' }), n: { $sum: 1 } } }]),
      ]);
      users = { total, last7, suspended, banned };
      userSeries = fill(series);
    }

    res.json({
      moderationRequired: REQUIRE_MODERATION,
      ads: {
        total: AD_STATUSES.reduce((sum, s) => sum + (byStatus[s] || 0), 0),
        active: byStatus.active || 0,
        pending: byStatus.pending || 0,
        rejected: byStatus.rejected || 0,
        sold: byStatus.sold || 0,
        last7: adsLast7,
      },
      users,
      chats: { total: chats },
      series: { ads: fill(adSeries), users: userSeries },
    });
  } catch (err) {
    console.error('admin stats error:', err);
    res.status(500).json({ message: 'Could not load the dashboard.' });
  }
};

// ---------- GET /admin/ads ----------
// ?status=pending|active|rejected|sold|all (default pending)  ?q=<words in the title>  ?page= ?limit=
// -> { ads, total, page, pages, counts: { pending, active, rejected, sold } }
exports.listAds = async (req, res) => {
  try {
    const { page, limit, skip } = pageOf(req.query);
    const wanted = req.query.status;
    const filter = {};
    if (wanted !== 'all') filter.status = AD_STATUSES.includes(wanted) ? wanted : 'pending';

    const words = String(req.query.q || '').trim().split(/\s+/).filter(Boolean).slice(0, 6);
    if (words.length) filter.$and = words.map((w) => ({ title: new RegExp(escapeRegex(w), 'i') }));

    const [ads, total, countRows] = await Promise.all([
      Ad.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('title price images status createdAt location condition category seller moderation')
        .populate('category', 'name')
        .lean(),
      Ad.countDocuments(filter),
      Ad.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);

    const sellers = await sellerNames(ads.map((a) => a.seller));
    const counts = Object.fromEntries(AD_STATUSES.map((s) => [s, countRows.find((r) => r._id === s)?.n || 0]));

    res.json({
      ads: ads.map((a) => ({
        _id: a._id,
        title: a.title,
        price: a.price,
        status: a.status,
        condition: a.condition,
        location: a.location,
        createdAt: a.createdAt,
        images: (a.images || []).slice(0, 4),
        category: a.category?.name || '',
        seller: sellers.get(String(a.seller)) || { _id: String(a.seller), name: 'Unknown', email: '' },
        moderation: a.moderation?.reason ? { reason: a.moderation.reason, at: a.moderation.at } : null,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      counts,
    });
  } catch (err) {
    console.error('admin listAds error:', err);
    res.status(500).json({ message: 'Could not load the ads.' });
  }
};

// ---------- PATCH /admin/ads/:id/status ----------
// { status: 'active' | 'rejected' | 'pending', reason }   rejecting needs a reason (the seller can be told why)
exports.setAdStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Ad not found' });

    const status = req.body.status;
    if (!['active', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ message: 'Choose approve, reject or pending.' });
    }
    const reason = reasonOf(req.body);
    if (status === 'rejected' && !reason) return res.status(400).json({ message: 'Please say why the ad is rejected.' });

    const ad = await Ad.findByIdAndUpdate(
      id,
      { $set: { status, moderation: { reason: status === 'rejected' ? reason : '', by: actorId(req), at: new Date() } } },
      { new: true }
    )
      .select('status moderation')
      .lean();
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    res.json({ _id: ad._id, status: ad.status });
  } catch (err) {
    console.error('admin setAdStatus error:', err);
    res.status(500).json({ message: 'Could not update the ad.' });
  }
};

// ---------- DELETE /admin/ads/:id ----------
// Removes the ad for good, and its photos. Chats and wishlists that point to it show "no longer available".
exports.deleteAd = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'Ad not found' });

    const ad = await Ad.findById(id).select('images').lean();
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    await Ad.deleteOne({ _id: id });
    removeImages(ad.images);
    res.json({ deleted: true });
  } catch (err) {
    console.error('admin deleteAd error:', err);
    res.status(500).json({ message: 'Could not remove the ad.' });
  }
};

// ---------- GET /admin/users ----------  (admins only)
// ?q=<name or email>  ?status=active|suspended|banned  ?role=user|moderator|admin  ?page= ?limit=
exports.listUsers = async (req, res) => {
  try {
    const User = findUserModel();
    if (!User) return noUserModel(res);

    const { page, limit, skip } = pageOf(req.query);
    const open = { strictQuery: false };
    const and = [];

    const q = String(req.query.q || '').trim();
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      and.push({ $or: [{ name: rx }, { Name: rx }, { fullName: rx }, { username: rx }, { email: rx }] });
    }
    if (req.query.status === 'active') and.push({ accountStatus: { $nin: ['suspended', 'banned'] } });
    else if (['suspended', 'banned'].includes(req.query.status)) and.push({ accountStatus: req.query.status });
    if (ROLES.includes(req.query.role)) {
      const rx = new RegExp(`^${req.query.role}$`, 'i');
      // anyone without a role counts as a normal user
      and.push(req.query.role === 'user' ? { $nor: [{ role: /^(admin|moderator)$/i }, { Role: /^(admin|moderator)$/i }] } : { $or: [{ role: rx }, { Role: rx }] });
    }
    const filter = and.length ? { $and: and } : {};

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .select('name Name fullName username email role Role isAdmin accountStatus accountStatusReason')
        .setOptions(open)
        .lean(),
      User.countDocuments(filter).setOptions(open),
    ]);

    // how many ads each of them has posted
    const ids = users.map((u) => String(u._id)).filter((id) => mongoose.isValidObjectId(id));
    const adRows = ids.length
      ? await Ad.aggregate([{ $match: { seller: { $in: ids.map(toObjectId) } } }, { $group: { _id: '$seller', n: { $sum: 1 } } }])
      : [];
    const adCounts = new Map(adRows.map((r) => [String(r._id), r.n]));

    res.json({
      users: users.map((u) => ({
        _id: String(u._id),
        name: nameOf(u),
        email: u.email || '',
        role: roleOfUser(u) || 'user',
        accountStatus: u.accountStatus || 'active',
        reason: u.accountStatusReason || '',
        joined: createdAtOf(u._id),
        ads: adCounts.get(String(u._id)) || 0,
      })),
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    console.error('admin listUsers error:', err);
    res.status(500).json({ message: 'Could not load the users.' });
  }
};

// ---------- PATCH /admin/users/:id/status ----------  (admins only)
// { status: 'active' | 'suspended' | 'banned', reason }
// Not yourself and not another admin. A ban also takes the person's live ads off the site.
exports.setUserStatus = async (req, res) => {
  try {
    const User = findUserModel();
    if (!User) return noUserModel(res);

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'User not found' });

    const status = req.body.status;
    if (!ACCOUNT_STATUSES.includes(status)) return res.status(400).json({ message: 'Choose active, suspended or banned.' });
    if (sameId(id, req.account.id)) return res.status(400).json({ message: "You can't change your own account." });

    const target = await User.findById(id).lean();
    if (!target) return res.status(404).json({ message: 'User not found' });
    if (roleOfUser(target) === 'admin') return res.status(403).json({ message: "Admins can't be suspended or banned." });

    const reason = reasonOf(req.body);
    if (status !== 'active' && !reason) return res.status(400).json({ message: 'Please give a reason.' });

    await User.updateOne(
      { _id: id },
      { $set: { accountStatus: status, accountStatusReason: status === 'active' ? '' : reason, accountStatusAt: new Date() } },
      { strict: false }
    );

    let adsHidden = 0;
    if (status === 'banned') {
      const result = await Ad.updateMany(
        { seller: id, status: { $in: ['active', 'pending'] } },
        { $set: { status: 'rejected', moderation: { reason: 'The seller\u2019s account was banned', by: actorId(req), at: new Date() } } }
      );
      adsHidden = result.modifiedCount ?? result.nModified ?? 0;
    }

    res.json({ accountStatus: status, adsHidden });
  } catch (err) {
    console.error('admin setUserStatus error:', err);
    res.status(500).json({ message: 'Could not update the account.' });
  }
};

// ---------- PATCH /admin/users/:id/role ----------  (admins only)
// { role: 'user' | 'moderator' | 'admin' }   not your own role
exports.setUserRole = async (req, res) => {
  try {
    const User = findUserModel();
    if (!User) return noUserModel(res);

    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return res.status(404).json({ message: 'User not found' });

    const { role } = req.body;
    if (!ROLES.includes(role)) return res.status(400).json({ message: 'Choose user, moderator or admin.' });
    if (sameId(id, req.account.id)) return res.status(400).json({ message: "You can't change your own role." });

    const target = await User.findById(id).lean();
    if (!target) return res.status(404).json({ message: 'User not found' });

    // keep using whichever spelling your users already have
    const field = 'Role' in target && !('role' in target) ? 'Role' : 'role';
    await User.updateOne({ _id: id }, { $set: { [field]: role } }, { strict: false });

    res.json({ role });
  } catch (err) {
    console.error('admin setUserRole error:', err);
    res.status(500).json({ message: 'Could not change the role.' });
  }
};
// BackEnd/src/modules/subscription/subscription.controller.js

const crypto = require('crypto');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const Ad = require('../ads/ad.model');
const findUserModel = require('../../utils/findUserModel');
const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = require('../../config/razorpay');
const { PLANS, getEffectivePlan } = require('../../config/plans');

function getUserId(req) {
  const user = req.user || {};
  const key = Object.keys(user).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? user[key] : undefined;
}

function getRazorpayClient() {
  if (
    !RAZORPAY_KEY_ID ||
    !RAZORPAY_KEY_SECRET ||
    RAZORPAY_KEY_ID.includes('xxxxx') ||
    RAZORPAY_KEY_SECRET.includes('xxxxx')
  ) {
    throw new Error('Add your real Razorpay Test keys in BackEnd/src/config/razorpay.js');
  }
  return new Razorpay({
    key_id: RAZORPAY_KEY_ID,
    key_secret: RAZORPAY_KEY_SECRET,
  });
}

// ---------- GET /subscription ----------
exports.getStatus = async (req, res) => {
  try {
    const userId = getUserId(req);
    const User = findUserModel();
    if (!userId || !User) return res.status(401).json({ message: 'Please log in again' });

    const user = await User.findById(userId)
      .select('name Name email plan planExpiresAt featuredCredits lastPaymentId lastOrderId')
      .lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    const activePlan = getEffectivePlan(user);
    const credits = activePlan.id === 'free' ? 0 : Number(user.featuredCredits || 0);

    const myAds = await Ad.find({
      seller: userId,
      status: { $in: ['active', 'pending'] },
    })
      .sort({ createdAt: -1 })
      .select('title price images status promotedUntil createdAt')
      .lean();

    res.json({
      plan: activePlan,
      planExpiresAt: activePlan.id === 'free' ? null : user.planExpiresAt || null,
      featuredCredits: credits,
      lastPaymentId: user.lastPaymentId || null,
      lastOrderId: user.lastOrderId || null,
      activeAdCount: myAds.length,
      myAds,
      plans: Object.values(PLANS),
    });
  } catch (err) {
    console.error('getStatus error:', err);
    res.status(500).json({ message: 'Could not load membership details' });
  }
};

// ---------- POST /subscription/order ----------
exports.createOrder = async (req, res) => {
  try {
    const userId = getUserId(req);
    const User = findUserModel();
    if (!userId || !User) return res.status(401).json({ message: 'Please log in again' });

    const plan = PLANS[req.body.planId];
    if (!plan || plan.price <= 0) {
      return res.status(400).json({ message: 'Please choose a valid paid plan' });
    }

    const user = await User.findById(userId).select('name Name email').lean();
    const razorpay = getRazorpayClient();

    const receipt = `sub_${String(userId).slice(-8)}_${Date.now()}`;
    const order = await razorpay.orders.create({
      amount: plan.price * 100, // Razorpay takes amount in paise
      currency: 'INR',
      receipt,
      notes: { userId: String(userId), planId: plan.id },
    });

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
      plan,
      prefill: {
        name: user?.name ?? user?.Name ?? '',
        email: user?.email ?? '',
      },
    });
  } catch (err) {
    console.error('createOrder error:', err);
    res.status(500).json({ message: err.message || 'Could not start Razorpay order' });
  }
};

// ---------- POST /subscription/verify ----------
exports.verifyPayment = async (req, res) => {
  try {
    const userId = getUserId(req);
    const User = findUserModel();
    if (!userId || !User) return res.status(401).json({ message: 'Please log in again' });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body;
    const plan = PLANS[planId];

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !plan) {
      return res.status(400).json({ message: 'Missing payment verification details' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: 'Payment signature verification failed' });
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await User.updateOne(
      { _id: userId },
      {
        $set: {
          plan: plan.id,
          planExpiresAt: expiresAt,
          featuredCredits: plan.boosts,
          lastPaymentId: razorpay_payment_id,
          lastOrderId: razorpay_order_id,
        },
      },
      { strict: false }
    );

    res.json({
      verified: true,
      plan,
      planExpiresAt: expiresAt,
      featuredCredits: plan.boosts,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
    });
  } catch (err) {
    console.error('verifyPayment error:', err);
    res.status(500).json({ message: 'Could not verify payment' });
  }
};

// ---------- POST /subscription/boost/:adId ----------
exports.boostAd = async (req, res) => {
  try {
    const userId = getUserId(req);
    const User = findUserModel();
    if (!userId || !User) return res.status(401).json({ message: 'Please log in again' });

    const { adId } = req.params;
    if (!mongoose.isValidObjectId(adId)) return res.status(400).json({ message: 'Invalid ad ID' });

    const user = await User.findById(userId).select('plan planExpiresAt featuredCredits').lean();
    const activePlan = getEffectivePlan(user);
    const credits = activePlan.id === 'free' ? 0 : Number(user?.featuredCredits || 0);

    if (credits <= 0) {
      return res.status(403).json({ message: 'No Featured Boost credits left. Upgrade your plan to get more.' });
    }

    const ad = await Ad.findOne({ _id: adId, seller: userId, status: { $in: ['active', 'pending'] } });
    if (!ad) return res.status(404).json({ message: 'Ad not found' });

    if (ad.promotedUntil && new Date(ad.promotedUntil) > new Date()) {
      return res.status(400).json({ message: 'This ad is already Featured.' });
    }

    const promotedUntil = new Date(Date.now() + activePlan.boostDays * 24 * 60 * 60 * 1000);
    ad.promotedUntil = promotedUntil;
    await ad.save();

    await User.updateOne(
      { _id: userId },
      { $set: { featuredCredits: credits - 1 } },
      { strict: false }
    );

    res.json({
      adId: ad._id,
      promotedUntil,
      featuredCredits: credits - 1,
    });
  } catch (err) {
    console.error('boostAd error:', err);
    res.status(500).json({ message: 'Could not boost this ad' });
  }
};
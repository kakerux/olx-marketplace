// BackEnd/src/config/plans.js

const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    maxAds: 3,
    boosts: 0,
    boostDays: 0,
    badge: null,
  },
  pro: {
    id: 'pro',
    name: 'Pro Seller',
    price: 199,
    maxAds: 15,
    boosts: 3,
    boostDays: 7,
    badge: 'Pro Member',
  },
  business: {
    id: 'business',
    name: 'Business Dealer',
    price: 499,
    maxAds: 9999,
    boosts: 10,
    boostDays: 14,
    badge: 'Verified Dealer',
  },
};

function getEffectivePlan(user) {
  const key = String(user?.plan || 'free').toLowerCase();
  if (key === 'free' || !PLANS[key]) return PLANS.free;
  if (user?.planExpiresAt && new Date(user.planExpiresAt) < new Date()) {
    return PLANS.free;
  }
  return PLANS[key];
}

module.exports = { PLANS, getEffectivePlan };
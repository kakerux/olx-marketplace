// BackEnd/src/modules/profile/profile.controller.js

const mongoose = require('mongoose');
const { getEffectivePlan } = require('../../config/plans');

function getUserId(req) {
  const user = req.user || {};
  const key = Object.keys(user).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? user[key] : undefined;
}

function findUserModel() {
  const name = mongoose.modelNames().find((n) => /^users?$/i.test(n));
  return name ? mongoose.model(name) : null;
}

function buildProfileResponse(user) {
  const name =
    user.name ??
    user.Name ??
    user.fullName ??
    user.username ??
    (user.email ? String(user.email).split('@')[0] : 'Account');

  const activePlan = getEffectivePlan(user);

  return {
    id: String(user._id),
    name,
    email: user.email,
    role: user.role ?? user.Role,
    phone: user.phone ?? user.Phone ?? user.mobile ?? user.phoneNumber ?? '',
    city: user.city ?? user.location ?? '',
    showPhone: user.showPhone !== false,
    memberSince: user.createdAt || null,
    plan: activePlan,
    planExpiresAt: activePlan.id === 'free' ? null : user.planExpiresAt || null,
    featuredCredits: activePlan.id === 'free' ? 0 : Number(user.featuredCredits || 0),
  };
}

// ---------- GET /profile ----------
exports.getProfile = async (req, res) => {
  try {
    const id = getUserId(req);
    if (!id) return res.status(401).json({ message: 'Please log in again' });

    const User = findUserModel();
    if (!User) {
      console.error('No User model found. Registered models:', mongoose.modelNames());
      return res.status(500).json({ message: 'Server could not find the User model' });
    }

    const user = await User.findById(id).lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    // never send the password
    res.json(buildProfileResponse(user));
  } catch (err) {
    console.error('getProfile error:', err);
    res.status(500).json({ message: 'Could not load your profile' });
  }
};

// ---------- PATCH /profile ----------
exports.updateProfile = async (req, res) => {
  try {
    const id = getUserId(req);
    if (!id) return res.status(401).json({ message: 'Please log in again' });

    const User = findUserModel();
    if (!User) return res.status(500).json({ message: 'Server could not find the User model' });

    const existing = await User.findById(id).lean();
    if (!existing) return res.status(404).json({ message: 'User not found' });

    const cleanName = String(req.body.name || '').trim();
    const cleanPhone = String(req.body.phone || '').trim();
    const cleanCity = String(req.body.city || '').trim();
    const showPhone = req.body.showPhone !== false;

    if (cleanName.length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters' });
    }
    if (cleanName.length > 80) {
      return res.status(400).json({ message: 'Name must be under 80 characters' });
    }
    if (cleanPhone && !/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Please enter a valid phone number' });
    }
    if (cleanCity.length > 80) {
      return res.status(400).json({ message: 'City name is too long' });
    }

    const update = {
      name: cleanName,
      phone: cleanPhone,
      city: cleanCity,
      showPhone,
    };
    // Keep capitalized field in sync if your User schema uses `Name`
    if (existing.Name !== undefined) update.Name = cleanName;

    await User.updateOne({ _id: id }, { $set: update }, { strict: false });

    const updated = await User.findById(id).lean();
    res.json({
      message: 'Profile updated successfully.',
      profile: buildProfileResponse(updated),
    });
  } catch (err) {
    console.error('updateProfile error:', err);
    res.status(500).json({ message: 'Could not update your profile' });
  }
};
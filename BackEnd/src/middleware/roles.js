// BackEnd/src/middleware/roles.js
//
// Two guards that run AFTER your auth middleware (they need req.user):
//
//   requireRole('admin', 'moderator')   only these roles may pass
//   requireActiveUser                   suspended or banned accounts may not post, chat or call
//
// requireRole looks at the token first (a quick no) and then at the user in the database, so
// someone who was demoted or banned loses access at once, not when their token expires.
// If your User model cannot be found, it falls back to the role inside the token.
//
// The role is read from "role" or "Role" on the user (or isAdmin: true). The account state is the
// field "accountStatus": 'active' (or missing), 'suspended' or 'banned'. The admin panel sets it.

const findUserModel = require('../utils/findUserModel');

const idOf = (user) => {
  const key = Object.keys(user || {}).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? user[key] : undefined;
};

const roleOfToken = (user) => String(user?.Role ?? user?.role ?? '').toLowerCase();
const roleOfUser = (u) => String(u?.role ?? u?.Role ?? (u?.isAdmin ? 'admin' : '')).toLowerCase();
const blocked = (u) => ['suspended', 'banned'].includes(u?.accountStatus);

const requireRole = (...allowed) => async (req, res, next) => {
  try {
    if (!allowed.includes(roleOfToken(req.user))) {
      return res.status(403).json({ message: 'You do not have access to this.', code: 'no-access' });
    }

    const User = findUserModel();
    const id = idOf(req.user);
    if (!User || !id) {
      req.account = { id: id ? String(id) : '', role: roleOfToken(req.user) };
      return next();
    }

    const account = await User.findById(id).lean();
    if (!account) return res.status(401).json({ message: 'This account no longer exists.' });
    if (blocked(account)) return res.status(403).json({ message: 'This account is suspended.', code: 'account-blocked' });
    if (!allowed.includes(roleOfUser(account))) {
      return res.status(403).json({ message: 'You do not have access to this.', code: 'no-access' });
    }

    req.account = { id: String(account._id), role: roleOfUser(account) };
    return next();
  } catch (err) {
    console.error('requireRole error:', err);
    return res.status(500).json({ message: 'Could not check your access.' });
  }
};

const requireActiveUser = async (req, res, next) => {
  try {
    const User = findUserModel();
    const id = idOf(req.user);
    if (!User || !id) return next();

    const account = await User.findById(id).select('accountStatus').lean();
    if (blocked(account)) {
      return res.status(403).json({
        message: account.accountStatus === 'banned' ? 'This account has been banned.' : 'This account is suspended.',
        code: 'account-blocked',
      });
    }
    return next();
  } catch (err) {
    console.error('requireActiveUser error:', err); // a lookup problem should not lock everyone out
    return next();
  }
};

module.exports = { requireRole, requireActiveUser, roleOfUser };
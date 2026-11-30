// BackEnd/src/modules/chat/chat.controller.js
//
// Every route here needs a login. Nobody can read or write a conversation unless they are
// its buyer or its seller (anyone else gets a "not found", so chats cannot be guessed).
// After a message is saved, or a chat is read, both people are told through Socket.IO (utils/socket.js)
// so their pages update at once. Only the conversation id is sent, the page then asks for the details here.

const mongoose = require('mongoose');
const { Conversation, Message } = require('./chat.model');
const Ad = require('../ads/ad.model');
const findUserModel = require('../../utils/findUserModel');
const { REQUIRE_MODERATION } = require('../../config/limits');
const { emitToUsers } = require('../../utils/socket');

const MAX_TEXT = 1000;            // characters in one message
const MAX_OFFER = 100000000;      // largest offer in rupees
const MESSAGES_PER_LOAD = 200;    // most messages sent back at once

// the ads people may start a chat about (same rule as the public ad list)
const visibleStatuses = () => (REQUIRE_MODERATION ? ['active'] : ['active', 'pending']);

// ---------- small helpers ----------

// your auth middleware sets req.user = the decoded token, e.g. { UserId, Role }
function getUserId(req) {
  const user = req.user || {};
  const key = Object.keys(user).find((k) => /^(user_?id|id|_id)$/i.test(k));
  return key ? user[key] : undefined;
}

const sameId = (a, b) => String(a) === String(b);
const roleOf = (conv, userId) => (sameId(conv.buyer, userId) ? 'buyer' : sameId(conv.seller, userId) ? 'seller' : null);
const otherRole = (role) => (role === 'buyer' ? 'seller' : 'buyer');
const nameOf = (user) => user?.name ?? user?.Name ?? user?.fullName ?? user?.username ?? 'OLX User';

async function loadAds(ids) {
  if (ids.length === 0) return new Map();
  const ads = await Ad.find({ _id: { $in: ids } }).select('title price images status seller').lean();
  return new Map(ads.map((a) => [String(a._id), a]));
}

async function loadNames(ids) {
  const User = findUserModel();
  if (!User || ids.length === 0) return new Map();
  const users = await User.find({ _id: { $in: ids } }).select('name Name fullName username').lean();
  return new Map(users.map((u) => [String(u._id), nameOf(u)]));
}

// what the browser needs to draw one conversation, from the point of view of `me`
function toSummary(conv, me, ad, names) {
  const role = roleOf(conv, me);
  const other = otherRole(role);
  const otherId = conv[other];
  const last = conv.lastMessage?.at ? conv.lastMessage : null;

  return {
    _id: conv._id,
    role,
    ad: ad
      ? { _id: ad._id, title: ad.title, price: ad.price, image: ad.images?.[0] || null, status: ad.status }
      : { _id: conv.ad, title: 'This ad is no longer available', price: null, image: null, status: 'removed' },
    other: { _id: otherId, name: names.get(String(otherId)) || 'OLX User' },
    lastMessage: last ? { text: last.text, mine: sameId(last.sender, me), at: last.at } : null,
    unread: conv.unread?.[role] || 0,            // messages I have not read
    unreadByOther: conv.unread?.[other] || 0,    // my messages the other person has not read yet
    important: Boolean(conv.important?.[role]),
    updatedAt: last?.at || conv.updatedAt || conv.createdAt,
  };
}

const toMessage = (m, me) => ({
  _id: m._id,
  mine: sameId(m.sender, me),
  type: m.type || 'text',
  text: m.text,
  amount: m.amount ?? null,
  createdAt: m.createdAt,
});

// the conversation, only if `me` is one of its two people
async function loadMyConversation(req, res) {
  const me = getUserId(req);
  if (!me) {
    res.status(401).json({ message: 'Please log in again' });
    return null;
  }
  const { id } = req.params;
  const conv = mongoose.isValidObjectId(id) ? await Conversation.findById(id).lean() : null;
  const role = conv && roleOf(conv, me);
  if (!role) {
    res.status(404).json({ message: 'Conversation not found' });
    return null;
  }
  return { conv, role, me };
}

// ---------- POST /chat/conversations ----------
// { adId } -> { conversationId }. Opens the chat with that ad's seller, or the one you already have.
exports.start = async (req, res) => {
  try {
    const me = getUserId(req);
    if (!me) return res.status(401).json({ message: 'Please log in again' });

    const { adId } = req.body;
    if (!mongoose.isValidObjectId(adId)) return res.status(400).json({ message: 'Please choose an ad to chat about' });

    const ad = await Ad.findOne({ _id: adId, status: { $in: [...visibleStatuses(), 'sold'] } })
      .select('seller status')
      .lean();
    if (!ad) return res.status(404).json({ message: 'This ad is not available' });
    if (sameId(ad.seller, me)) return res.status(400).json({ message: "You can't chat with yourself" });

    // an old chat about a sold item can still be opened, but a new one cannot be started
    const existing = await Conversation.findOne({ ad: ad._id, buyer: me }).select('_id').lean();
    if (existing) return res.json({ conversationId: existing._id });
    if (ad.status === 'sold') return res.status(409).json({ message: 'This item has been sold' });

    const conv = await Conversation.findOneAndUpdate(
      { ad: ad._id, buyer: me },
      { $setOnInsert: { seller: ad.seller } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    res.status(201).json({ conversationId: conv._id });
  } catch (err) {
    console.error('chat start error:', err);
    res.status(500).json({ message: 'Could not start the chat' });
  }
};

// ---------- GET /chat/conversations ----------
// The inbox: every chat that has at least one message, newest first.
exports.list = async (req, res) => {
  try {
    const me = getUserId(req);
    if (!me) return res.status(401).json({ message: 'Please log in again' });

    const convs = await Conversation.find({ $or: [{ buyer: me }, { seller: me }], 'lastMessage.at': { $exists: true } })
      .sort({ 'lastMessage.at': -1 })
      .limit(200)
      .lean();

    const [ads, names] = await Promise.all([
      loadAds(convs.map((c) => c.ad)),
      loadNames(convs.map((c) => (sameId(c.buyer, me) ? c.seller : c.buyer))),
    ]);

    res.json(convs.map((c) => toSummary(c, me, ads.get(String(c.ad)), names)));
  } catch (err) {
    console.error('chat list error:', err);
    res.status(500).json({ message: 'Could not load your chats' });
  }
};

// ---------- GET /chat/conversations/:id/messages ----------
// Opening a chat marks it as read. ?after=<messageId> returns only newer messages (used for polling).
// -> { conversation: {...}, messages: [...] }
exports.messages = async (req, res) => {
  try {
    const mine = await loadMyConversation(req, res);
    if (!mine) return;
    const { conv, role, me } = mine;

    let docs;
    if (mongoose.isValidObjectId(req.query.after)) {
      docs = await Message.find({ conversation: conv._id, _id: { $gt: req.query.after } })
        .sort({ _id: 1 })
        .limit(MESSAGES_PER_LOAD)
        .lean();
    } else {
      docs = await Message.find({ conversation: conv._id }).sort({ _id: -1 }).limit(MESSAGES_PER_LOAD).lean();
      docs.reverse(); // oldest first
    }

    if (conv.unread?.[role] > 0) {
      await Conversation.updateOne({ _id: conv._id }, { $set: { [`unread.${role}`]: 0 } });
      conv.unread[role] = 0;
      // the other person's ticks turn "read", and my own other tabs update their unread count
      emitToUsers([me, conv[otherRole(role)]], 'conversation:read', { conversationId: String(conv._id) });
    }

    const [ads, names] = await Promise.all([loadAds([conv.ad]), loadNames([conv[otherRole(role)]])]);
    res.json({
      conversation: toSummary(conv, me, ads.get(String(conv.ad)), names),
      messages: docs.map((m) => toMessage(m, me)),
    });
  } catch (err) {
    console.error('chat messages error:', err);
    res.status(500).json({ message: 'Could not load the messages' });
  }
};

// ---------- POST /chat/conversations/:id/messages ----------
// { text }                      a normal message
// { type: 'offer', amount }     an offer (only the buyer can make one)
exports.send = async (req, res) => {
  try {
    const mine = await loadMyConversation(req, res);
    if (!mine) return;
    const { conv, role, me } = mine;

    const type = req.body.type === 'offer' ? 'offer' : 'text';
    let text = String(req.body.text ?? '').trim();
    let amount;

    if (type === 'offer') {
      if (role !== 'buyer') return res.status(403).json({ message: 'Only the buyer can make an offer' });

      amount = Math.round(Number(req.body.amount));
      if (!Number.isFinite(amount) || amount < 1 || amount > MAX_OFFER) {
        return res.status(400).json({ message: 'Please enter a valid offer' });
      }

      const ad = await Ad.findById(conv.ad).select('status').lean();
      if (!ad || ad.status === 'sold') return res.status(409).json({ message: 'This item has been sold' });

      text = `Offer: \u20B9 ${amount.toLocaleString('en-IN')}`;
    } else {
      if (!text) return res.status(400).json({ message: 'Type a message first' });
      if (text.length > MAX_TEXT) return res.status(400).json({ message: `Messages can be up to ${MAX_TEXT} characters` });
    }

    const message = await Message.create({ conversation: conv._id, sender: me, type, text, amount });
    const plain = typeof message.toObject === 'function' ? message.toObject() : message;

    await Conversation.updateOne(
      { _id: conv._id },
      {
        $set: { lastMessage: { text, sender: me, at: plain.createdAt || new Date() } },
        $inc: { [`unread.${otherRole(role)}`]: 1 },
      }
    );

    emitToUsers([me, conv[otherRole(role)]], 'message:new', { conversationId: String(conv._id) });

    res.status(201).json(toMessage(plain, me));
  } catch (err) {
    console.error('chat send error:', err);
    res.status(500).json({ message: 'Could not send your message' });
  }
};

// ---------- PATCH /chat/conversations/:id/important ----------
// { important: true | false } -> { important }   (stars the chat, only for you)
exports.important = async (req, res) => {
  try {
    const mine = await loadMyConversation(req, res);
    if (!mine) return;
    const { conv, role } = mine;

    if (typeof req.body.important !== 'boolean') return res.status(400).json({ message: 'important must be true or false' });

    await Conversation.updateOne({ _id: conv._id }, { $set: { [`important.${role}`]: req.body.important } });
    res.json({ important: req.body.important });
  } catch (err) {
    console.error('chat important error:', err);
    res.status(500).json({ message: 'Could not update the chat' });
  }
};

// ---------- GET /chat/unread ----------
// { count } = messages waiting for you across all chats (the number on the header's chat icon)
exports.unread = async (req, res) => {
  try {
    const me = getUserId(req);
    if (!me) return res.status(401).json({ message: 'Please log in again' });

    const rows = await Conversation.find({ $or: [{ buyer: me }, { seller: me }] }).select('buyer seller unread').lean();
    const count = rows.reduce((sum, c) => sum + (c.unread?.[roleOf(c, me)] || 0), 0);
    res.json({ count });
  } catch (err) {
    console.error('chat unread error:', err);
    res.status(500).json({ message: 'Could not count your messages' });
  }
};
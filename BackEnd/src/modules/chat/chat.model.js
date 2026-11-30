// BackEnd/src/modules/chat/chat.model.js
//
// Two models in one file (the module keeps its three files):
//   Conversation  one chat between a buyer and the seller of ONE ad
//   Message       one message (or offer) inside a conversation
//
// const { Conversation, Message } = require('./chat.model');

const mongoose = require('mongoose');

const { Schema } = mongoose;

const conversationSchema = new Schema(
  {
    ad: { type: Schema.Types.ObjectId, ref: 'Ad', required: true },
    buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    seller: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // shown in the inbox, so the list does not have to load every message
    lastMessage: { text: String, sender: Schema.Types.ObjectId, at: Date },

    // messages each person has not opened yet
    unread: { buyer: { type: Number, default: 0 }, seller: { type: Number, default: 0 } },

    // each person can star the conversation for themselves
    important: { buyer: { type: Boolean, default: false }, seller: { type: Boolean, default: false } },
  },
  { timestamps: true }
);

// one chat per buyer per ad (clicking "Chat with seller" twice opens the same chat)
conversationSchema.index({ ad: 1, buyer: 1 }, { unique: true });

const messageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['text', 'offer'], default: 'text' },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    amount: { type: Number, min: 1 }, // only for offers
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

messageSchema.index({ conversation: 1, _id: 1 });

module.exports = {
  Conversation: mongoose.model('Conversation', conversationSchema),
  Message: mongoose.model('Message', messageSchema),
};
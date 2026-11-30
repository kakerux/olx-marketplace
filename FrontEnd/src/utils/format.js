// FrontEnd/src/utils/format.js

export const formatPrice = (n) => `\u20B9 ${Number(n).toLocaleString('en-IN')}`;

// "Today", "Yesterday", "3 days ago", or a date for older ads
export const timeAgo = (iso) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

// drops empty values so they are not sent as "?q=&condition="
export const compact = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== '' && v !== null && v !== undefined));

// ---------- chat times ----------

const sameDay = (a, b) => a.toDateString() === b.toDateString();

// "13:18"
export const clockTime = (iso) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });

// in the inbox: "13:18" for today, "24/10/26" for older chats
export const inboxTime = (iso) => {
  const date = new Date(iso);
  return sameDay(date, new Date())
    ? clockTime(iso)
    : date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' });
};

// the line between days inside a chat: "Today", "Yesterday" or "24 Oct 2026"
export const dayLabel = (iso) => {
  const date = new Date(iso);
  const now = new Date();
  if (sameDay(date, now)) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

// the same for every message sent on one day
export const dayKey = (iso) => new Date(iso).toDateString();
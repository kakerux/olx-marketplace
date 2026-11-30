// FrontEnd/src/components/ChatThread.jsx
// The top and middle of the open chat: who you are talking to, the ad, a Call button,
// and the messages with a line between days.
//
// Props:
//   conversation   summary from the server (ad, other person, role, unreadByOther ...)
//   messages       oldest first
//   loading, error
//   onClose        the X (and the back arrow on small screens)
//   onUnauthorized called if the login ran out while asking for the phone number

import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, CheckCheck, Phone, X } from 'lucide-react';
import ChatThumb from './ChatThumb';
import { errorClass } from './formStyles';
import { API_URL } from '../config';
import { clockTime, dayKey, dayLabel, formatPrice } from '../utils/format';

const readError = (err, fallback) => {
  const data = err.response?.data;
  return (typeof data === 'string' ? data : data?.message) || fallback;
};

const Bubble = ({ message, unread }) => {
  const mine = message.mine;
  const offer = message.type === 'offer';

  return (
    <div
      className={`max-w-[80%] rounded-xl px-3.5 py-2 text-[15px] sm:max-w-[70%] ${
        offer ? 'border-2 border-accent bg-butter' : mine ? 'bg-tint' : 'border border-line bg-white'
      } ${mine ? 'ml-auto' : 'mr-auto'}`}
    >
      {offer ? (
        <>
          <p className="text-[12px] font-bold tracking-wide uppercase">{mine ? 'Your offer' : 'Offer'}</p>
          <p className="text-xl font-extrabold">{formatPrice(message.amount)}</p>
        </>
      ) : (
        <p className="break-words whitespace-pre-wrap">{message.text}</p>
      )}

      <p className="mt-0.5 flex items-center justify-end gap-1 text-[12px] text-muted">
        {clockTime(message.createdAt)}
        {mine &&
          (unread ? (
            <Check size={14} aria-label="Sent" />
          ) : (
            <CheckCheck size={14} aria-label="Read" className="text-brand" />
          ))}
      </p>
    </div>
  );
};

const ChatThread = ({ conversation, messages, loading, error, onClose, onUnauthorized }) => {
  const [phone, setPhone] = useState({ value: '', loading: false, error: '' });
  const box = useRef(null);
  const stickToBottom = useRef(true);

  // follow new messages, unless the person has scrolled up to read older ones
  const onScroll = () => {
    const el = box.current;
    if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  useEffect(() => {
    const el = box.current;
    if (el && (stickToBottom.current || messages[messages.length - 1]?.mine)) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const showPhone = async () => {
    setPhone({ value: '', loading: true, error: '' });
    try {
      const res = await axios.get(`${API_URL}/ads/${conversation.ad._id}/phone`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setPhone({ value: res.data.phone, loading: false, error: '' });
    } catch (err) {
      if (err.response?.status === 401) return onUnauthorized();
      setPhone({ value: '', loading: false, error: readError(err, 'Could not load the phone number.') });
    }
    return undefined;
  };

  if (!conversation) {
    return (
      <section aria-label="Conversation" className="flex min-h-0 flex-1 flex-col">
        {loading && <p className="p-6 text-muted">Loading messages...</p>}
        {error && (
          <p role="alert" className={`${errorClass} m-4`}>
            {error}
          </p>
        )}
      </section>
    );
  }

  const { ad, other, role } = conversation;
  const sold = ad.status === 'sold';

  // my newest messages that the other person has not opened yet get one tick instead of two
  const unreadIds = new Set();
  let left = conversation.unreadByOther;
  for (let i = messages.length - 1; i >= 0 && left > 0; i -= 1) {
    if (messages[i].mine) {
      unreadIds.add(messages[i]._id);
      left -= 1;
    }
  }

  let lastDay = '';
  const items = [];
  messages.forEach((m) => {
    const day = dayKey(m.createdAt);
    if (day !== lastDay) {
      lastDay = day;
      items.push(
        <p key={`day-${day}`} className="py-1 text-center text-[12px] font-bold tracking-wide text-ink uppercase">
          {dayLabel(m.createdAt)}
        </p>
      );
    }
    items.push(<Bubble key={m._id} message={m} unread={unreadIds.has(m._id)} />);
  });

  return (
    <section aria-label="Conversation" className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back to inbox"
          className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-tint lg:hidden"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>

        <ChatThumb ad={ad} name={other.name} size="size-[48px]" />

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold">{other.name}</h2>
          <p className="text-[13px] text-muted">{role === 'buyer' ? 'Seller' : 'Buyer'}</p>
        </div>

        {role === 'buyer' &&
          (phone.value ? (
            <a
              href={`tel:${phone.value}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border-2 border-brand px-4 font-bold text-brand"
            >
              <Phone size={17} aria-hidden="true" />
              {phone.value}
            </a>
          ) : (
            <button
              type="button"
              onClick={showPhone}
              disabled={phone.loading}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border-2 border-brand px-4 font-bold text-brand hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Phone size={17} aria-hidden="true" />
              {phone.loading ? 'Loading...' : 'Call'}
            </button>
          ))}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-tint"
        >
          <X size={22} aria-hidden="true" />
        </button>
      </header>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line px-4 py-2.5 text-[15px]">
        {ad.status === 'removed' ? (
          <span className="font-medium">{ad.title}</span>
        ) : (
          <Link to={`/ads/${ad._id}`} className="min-w-0 truncate font-medium uppercase hover:text-brand hover:underline">
            {ad.title}
          </Link>
        )}
        {ad.price !== null && <span className="font-bold">{formatPrice(ad.price)}</span>}
        {sold && <span className="rounded bg-ink px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">Sold</span>}
      </div>

      {phone.error && (
        <p role="alert" className="border-b border-line bg-[#fdecea] px-4 py-2 text-sm text-[#7a1a1f]">
          {phone.error}
        </p>
      )}

      <div
        ref={box}
        onScroll={onScroll}
        role="log"
        aria-label="Messages"
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-surface px-4 py-3"
      >
        {loading && messages.length === 0 && <p className="text-muted">Loading messages...</p>}
        {error && (
          <p role="alert" className={errorClass}>
            {error}
          </p>
        )}
        {!loading && !error && messages.length === 0 && (
          <p className="m-auto text-center text-muted">No messages yet. Say hello.</p>
        )}
        {items}
      </div>
    </section>
  );
};

export default ChatThread;
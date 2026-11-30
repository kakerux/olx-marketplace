// FrontEnd/src/components/ChatComposer.jsx
// The bottom of the open chat: CHAT and MAKE OFFER tabs, a tip card, quick replies and the message box.
// The little arrow on the tab strip folds the tip and the quick replies away.
//
// Props:
//   role            'buyer' or 'seller' (only buyers can make offers)
//   ad              { price, status } of the ad the chat is about
//   error           text to show above the box (a failed send), or ''
//   initialTab      'chat' or 'offer'
//   onSendText(text)     -> Promise<boolean>  true when it was sent
//   onSendOffer(amount)  -> Promise<boolean>

import { useState } from 'react';
import { ChevronDown, ChevronUp, HandCoins, MessageCircle, Send } from 'lucide-react';
import { formatPrice } from '../utils/format';

const BUYER_REPLIES = ['What’s your location?', 'More photos?', 'Make an offer', 'Are you there?', 'Reply back soon', 'When can we meet?'];
const SELLER_REPLIES = ['Yes, it is still available', 'Where are you located?', 'Can you come and see it?', 'The price is slightly negotiable', 'Sorry, it has been sold'];

// an offer a few percent under the asking price, rounded to the nearest 10 rupees
const suggestOffer = (price, percentOff) => Math.round((price * (100 - percentOff)) / 100 / 10) * 10;

const tab = (active) =>
  `flex min-h-14 cursor-pointer items-center justify-center gap-2 border-b-[3px] text-[16px] font-bold tracking-wide uppercase transition ${
    active ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;

const ChatComposer = ({ role, ad, error, initialTab = 'chat', onSendText, onSendOffer }) => {
  const sold = ad.status === 'sold';
  const canOffer = role === 'buyer' && !sold;

  const [active, setActive] = useState(initialTab === 'offer' && canOffer ? 'offer' : 'chat');
  const [helpOpen, setHelpOpen] = useState(true);
  const [text, setText] = useState('');
  const [offer, setOffer] = useState('');
  const [offerError, setOfferError] = useState('');
  const [sending, setSending] = useState(false);

  const replies = role === 'buyer' ? BUYER_REPLIES : SELLER_REPLIES;

  const sendText = async (value) => {
    const message = value.trim();
    if (!message || sending) return false;
    setSending(true);
    const ok = await onSendText(message);
    setSending(false);
    return ok;
  };

  const submitText = async (e) => {
    e.preventDefault();
    if (await sendText(text)) setText('');
  };

  const pickReply = async (reply) => {
    if (reply === 'Make an offer' && canOffer) {
      setActive('offer');
      return;
    }
    await sendText(reply);
  };

  const submitOffer = async (e) => {
    e.preventDefault();
    const amount = Math.round(Number(offer));
    if (!(amount > 0)) {
      setOfferError('Enter your offer in rupees.');
      return;
    }
    setOfferError('');
    setSending(true);
    const ok = await onSendOffer(amount);
    setSending(false);
    if (ok) {
      setOffer('');
      setActive('chat');
    }
  };

  return (
    <div className="shrink-0 border-t border-line bg-white">
      <div className="relative">
        <button
          type="button"
          onClick={() => setHelpOpen((open) => !open)}
          aria-expanded={helpOpen}
          aria-controls="composer-help"
          aria-label={helpOpen ? 'Hide suggestions' : 'Show suggestions'}
          className="absolute -top-4 left-1/2 z-10 grid size-8 -translate-x-1/2 cursor-pointer place-items-center rounded-full border border-line bg-white shadow-sm hover:border-brand"
        >
          {helpOpen ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
        </button>

        <div role="tablist" aria-label="Message type" className={`grid ${canOffer ? 'grid-cols-2' : 'grid-cols-1'} border-b border-line`}>
          <button type="button" role="tab" aria-selected={active === 'chat'} onClick={() => setActive('chat')} className={tab(active === 'chat')}>
            <MessageCircle size={20} aria-hidden="true" />
            Chat
          </button>
          {canOffer && (
            <button type="button" role="tab" aria-selected={active === 'offer'} onClick={() => setActive('offer')} className={tab(active === 'offer')}>
              <HandCoins size={20} aria-hidden="true" />
              Make offer
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="border-b border-line bg-[#fdecea] px-4 py-2 text-sm text-[#7a1a1f]">
          {error}
        </p>
      )}

      {/* ---------- CHAT ---------- */}
      {active === 'chat' && (
        <>
          <div id="composer-help" hidden={!helpOpen} className="px-4 pt-3">
            {sold && <p className="mb-3 rounded-md bg-tint px-3 py-2.5 text-sm font-medium">This item has been sold.</p>}

            <div className="flex items-center justify-between gap-4 rounded-md bg-tint px-4 py-3">
              <div>
                <p className="font-bold">{role === 'buyer' ? 'Chat to know more!' : 'Reply fast to sell faster!'}</p>
                <p className="text-sm">
                  {role === 'buyer'
                    ? 'Close the deal faster by asking more about the product or person.'
                    : 'Buyers who get quick answers are more likely to buy.'}
                </p>
              </div>
              <span aria-hidden="true" className="hidden size-12 shrink-0 place-items-center rounded-full bg-white text-brand sm:grid">
                <MessageCircle size={24} />
              </span>
            </div>

            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Quick replies">
              {replies.map((reply) => (
                <li key={reply}>
                  <button
                    type="button"
                    onClick={() => pickReply(reply)}
                    disabled={sending}
                    className="min-h-10 cursor-pointer rounded-md border-2 border-brand bg-white px-3.5 text-[15px] font-bold text-brand transition hover:bg-tint disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {reply}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={submitText} className="flex items-center gap-2 px-4 py-3">
            <label htmlFor="chat-message" className="sr-only">
              Type a message
            </label>
            <input
              id="chat-message"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a message"
              maxLength={1000}
              autoComplete="off"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-[#9db0c6] px-4 text-[16px] focus-visible:outline-2 focus-visible:outline-brand"
            />
            <button
              type="submit"
              disabled={!text.trim() || sending}
              aria-label="Send message"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={19} aria-hidden="true" />
            </button>
          </form>
        </>
      )}

      {/* ---------- MAKE OFFER ---------- */}
      {active === 'offer' && canOffer && (
        <form onSubmit={submitOffer} className="px-4 py-4">
          <div id="composer-help" hidden={!helpOpen}>
            <p className="font-bold">Make an offer</p>
            {ad.price !== null && <p className="mb-3 text-sm text-muted">Listed price {formatPrice(ad.price)}</p>}
            {ad.price !== null && (
              <ul className="mb-3 flex flex-wrap gap-2" aria-label="Suggested offers">
                {[5, 10, 15].map((percent) => (
                  <li key={percent}>
                    <button
                      type="button"
                      onClick={() => setOffer(String(suggestOffer(ad.price, percent)))}
                      className="min-h-10 cursor-pointer rounded-md border-2 border-brand bg-white px-3.5 text-[15px] font-bold text-brand hover:bg-tint"
                    >
                      {formatPrice(suggestOffer(ad.price, percent))} ({percent}% off)
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor="offer-amount" className="sr-only">
                Your offer in rupees
              </label>
              <input
                id="offer-amount"
                type="number"
                min="1"
                value={offer}
                onChange={(e) => setOffer(e.target.value)}
                placeholder="Your offer (₹)"
                className="min-h-11 w-full rounded-full border border-[#9db0c6] px-4 text-[16px] focus-visible:outline-2 focus-visible:outline-brand"
              />
              {offerError && (
                <p role="alert" className="mt-1.5 px-2 text-sm text-[#7a1a1f]">
                  {offerError}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={sending}
              className="min-h-11 shrink-0 cursor-pointer rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              Send offer
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ChatComposer;
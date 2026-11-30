// FrontEnd/src/components/ChatInbox.jsx
// The left side of the chat page: INBOX title, search, quick filters and the list of chats.
//
// Props:
//   conversations      list from GET /chat/conversations, or null while loading
//   error              error text, or ''
//   selectedId         the open chat ('' for none)
//   onSelect(id)       a chat was clicked
//   onToggleImportant(conversation)   the star was switched from the chat's menu

import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCheck, MoreVertical, Search, Star, X } from 'lucide-react';
import ChatThumb from './ChatThumb';
import { errorClass } from './formStyles';
import { inboxTime } from '../utils/format';
import useDismiss from '../utils/useDismiss';

const FILTERS = [['all', 'All'], ['unread', 'Unread'], ['important', 'Important'], ['buying', 'Buying'], ['selling', 'Selling']];

const matchesFilter = (c, filter) =>
  filter === 'unread' ? c.unread > 0
    : filter === 'important' ? c.important
      : filter === 'buying' ? c.role === 'buyer'
        : filter === 'selling' ? c.role === 'seller'
          : true;

const ChatInbox = ({ conversations, error, selectedId, onSelect, onToggleImportant }) => {
  const [filter, setFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState(null); // the chat whose menu is open

  const listRef = useRef(null);
  const closeMenu = useCallback(() => setMenuFor(null), []);
  useDismiss(listRef, menuFor !== null, closeMenu);

  const words = query.trim().toLowerCase();
  const shown = (conversations || []).filter(
    (c) =>
      matchesFilter(c, filter) &&
      (!words || [c.other.name, c.ad.title, c.lastMessage?.text || ''].some((t) => t.toLowerCase().includes(words)))
  );

  const toggleSearch = () => {
    setSearchOpen((open) => !open);
    setQuery('');
  };

  return (
    <section aria-label="Inbox" className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-4">
        <h1 className="text-[22px] font-extrabold tracking-wide uppercase">Inbox</h1>
        <button
          type="button"
          onClick={toggleSearch}
          aria-label={searchOpen ? 'Close search' : 'Search chats'}
          aria-expanded={searchOpen}
          className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-tint"
        >
          {searchOpen ? <X size={20} aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
        </button>
      </div>

      {searchOpen && (
        <div className="border-b border-line px-4 py-3">
          <label htmlFor="chat-search" className="sr-only">
            Search chats
          </label>
          <input
            id="chat-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ad or message"
            autoFocus
            className="min-h-10 w-full rounded-lg border border-[#9db0c6] px-3 text-[15px] focus-visible:outline-2 focus-visible:outline-brand"
          />
        </div>
      )}

      <div className="border-b border-line px-4 py-3">
        <p className="mb-2 text-[13px] text-ink">Quick filters</p>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={`min-h-9 cursor-pointer rounded-full border px-4 text-sm transition ${
                filter === value ? 'border-tint bg-tint font-bold text-brand' : 'border-ink/70 bg-white text-ink hover:border-brand'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto">
        {error && (
          <p role="alert" className={`${errorClass} m-4`}>
            {error}
          </p>
        )}
        {!error && conversations === null && <p className="p-4 text-muted">Loading chats...</p>}

        {conversations && conversations.length === 0 && (
          <div className="p-6 text-center">
            <p className="text-lg font-bold">No chats yet</p>
            <p className="mt-1 text-muted">When you message a seller, the chat shows up here.</p>
            <Link to="/search" className="mt-4 inline-flex min-h-10 items-center rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-dark">
              Browse ads
            </Link>
          </div>
        )}
        {conversations && conversations.length > 0 && shown.length === 0 && (
          <p className="p-6 text-center text-muted">No chats match.</p>
        )}

        <ul>
          {shown.map((c) => {
            const selected = c._id === selectedId;
            return (
              <li key={c._id} className={`relative border-b border-line ${selected ? 'bg-tint' : 'hover:bg-surface'}`}>
                <button
                  type="button"
                  onClick={() => onSelect(c._id)}
                  aria-current={selected ? 'true' : undefined}
                  className="flex w-full cursor-pointer gap-4 px-4 py-4 pr-12 text-left"
                >
                  <ChatThumb ad={c.ad} name={c.other.name} />

                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`flex min-w-0 items-center gap-1.5 text-[17px] ${c.unread > 0 ? 'font-extrabold' : 'font-bold'}`}>
                        <span className="truncate">{c.other.name}</span>
                        {c.important && <Star size={14} aria-label="Important" className="shrink-0 fill-accent text-accent" />}
                      </span>
                      {c.lastMessage && <span className="shrink-0 text-[13px] text-muted">{inboxTime(c.lastMessage.at)}</span>}
                    </span>

                    <span className="block truncate text-[15px] text-ink">{c.ad.title}</span>

                    <span className="mt-1 flex items-center gap-1.5 text-[15px] text-muted">
                      {c.lastMessage?.mine &&
                        (c.unreadByOther === 0 ? (
                          <CheckCheck size={16} aria-label="Read" className="shrink-0 text-brand" />
                        ) : (
                          <Check size={16} aria-label="Sent" className="shrink-0" />
                        ))}
                      <span className={`truncate ${c.unread > 0 ? 'font-bold text-ink' : ''}`}>{c.lastMessage?.text}</span>
                      {c.unread > 0 && (
                        <span
                          aria-label={`${c.unread} unread`}
                          className="ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-xs font-bold text-white"
                        >
                          {c.unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>

                {/* outside the row button, so the two buttons are not nested */}
                <button
                  type="button"
                  onClick={() => setMenuFor((open) => (open === c._id ? null : c._id))}
                  aria-label={`Options for the chat with ${c.other.name}`}
                  aria-expanded={menuFor === c._id}
                  className="absolute top-10 right-2 grid size-9 cursor-pointer place-items-center rounded-full hover:bg-white"
                >
                  <MoreVertical size={18} aria-hidden="true" />
                </button>

                {menuFor === c._id && (
                  <div className="absolute top-[4.75rem] right-3 z-10 w-56 rounded-lg border border-line bg-white p-1 shadow-[0_14px_34px_-18px_rgba(26,36,51,0.5)]">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuFor(null);
                        onToggleImportant(c);
                      }}
                      className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[15px] hover:bg-tint"
                    >
                      <Star size={17} aria-hidden="true" className={c.important ? 'fill-accent text-accent' : 'text-brand'} />
                      {c.important ? 'Remove from important' : 'Mark as important'}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default ChatInbox;
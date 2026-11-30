// FrontEnd/src/components/Navbar.jsx
// The top bar for every page: <Navbar />
// Logo, location pill, a wide search bar, Wishlist and Chat icons, a profile icon and Post Ad.
// The profile icon opens a menu: Cart, Subscription and Settings (Log out is inside Settings).

import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown, Crown, Heart, LogOut, MapPin, MessageCircle, Plus, Search, Settings, User, Package , UserPen ,
} from 'lucide-react';
import { API_URL } from '../config';
import { useSavedLocation, useWishlist } from '../utils/localStore';
import useDismiss from '../utils/useDismiss';
import { closeSocket, useSocketEvents } from '../utils/socket';

const menuItem =
  'flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-[15px] text-ink transition hover:bg-tint';

// a small icon-only link (the name shows as a tooltip and to screen readers)
const IconLink = ({ to, icon: Icon, label, badge = 0, badgeNoun = '' }) => (
  <Link
    to={to}
    aria-label={badge > 0 ? `${label}, ${badge}${badgeNoun ? ` ${badgeNoun}` : ''}` : label}
    title={label}
    className="relative grid size-10 shrink-0 place-items-center rounded-full text-ink transition hover:bg-tint hover:text-brand"
  >
    <Icon size={20} aria-hidden="true" />
    {badge > 0 && (
      <span className="absolute top-0.5 right-0 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] leading-none font-bold text-white">
        {badge}
      </span>
    )}
  </Link>
);

const Navbar = () => {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(urlQuery);
  useEffect(() => setQuery(urlQuery), [urlQuery]); // keeps the search box in step with the address bar
  const { count: wishlistCount } = useWishlist();

  // ---- unread chat messages (the number on the chat icon) ----
  const [unread, setUnread] = useState(0);
  const loadUnread = useCallback(() => {
    if (!token) return;
    axios
      .get(`${API_URL}/chat/unread`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setUnread(res.data.count))
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!token) {
      setUnread(0);
      return undefined;
    }
    loadUnread();
    const timer = setInterval(() => {
      if (!document.hidden) loadUnread(); // a slow safety net, the socket does the real work
    }, 60000);
    window.addEventListener('olx-unread-changed', loadUnread); // the chat page says "I just read something"
    return () => {
      clearInterval(timer);
      window.removeEventListener('olx-unread-changed', loadUnread);
    };
  }, [token, loadUnread]);

  // a new message, or a chat was read (maybe on another device): the server tells us at once
  useSocketEvents({ 'message:new': loadUnread, 'conversation:read': loadUnread });

  // ---- location pill ----
  const [location, setLocation] = useSavedLocation();
  const [locationOpen, setLocationOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const locationRef = useRef(null);
  const closeLocation = useCallback(() => setLocationOpen(false), []);
  useDismiss(locationRef, locationOpen, closeLocation);

  const openLocation = () => {
    setDraft(location);
    setLocationOpen((open) => !open);
  };
  const applyLocation = (value) => {
    setLocation(value);
    setLocationOpen(false);
  };

  // ---- profile menu ----
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const menuRef = useRef(null);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setSettingsOpen(false);
  }, []);
  useDismiss(menuRef, menuOpen, closeMenu);

  // ---- who is logged in ----
  useEffect(() => {
    if (!token) {
      setUser(null);
      return undefined;
    }
    let ignore = false;
    axios
      .get(`${API_URL}/profile`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => !ignore && setUser(res.data))
      .catch((err) => {
        if (ignore) return;
        if (err.response?.status === 401) {
          // the token has expired: treat the visitor as logged out
          localStorage.removeItem('token');
          setToken(null);
        }
      });
    return () => {
      ignore = true;
    };
  }, [token]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleLogout = () => {
    closeMenu();
    closeSocket();
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    navigate('/home');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto flex w-full max-w-[1920px] flex-wrap items-center gap-3 px-4 py-2.5 sm:px-6 md:flex-nowrap lg:px-8">
        <Link to="/home" className="text-[28px] leading-none font-bold text-ink">
          OL<span className="text-brand">X</span>
        </Link>

        {/* location */}
        <div ref={locationRef} className="relative hidden md:block">
          <button
            type="button"
            onClick={openLocation}
            aria-expanded={locationOpen}
            aria-haspopup="dialog"
            className="flex min-h-11 w-[190px] cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3.5 text-left text-[15px] text-ink transition hover:border-brand"
          >
            <MapPin size={18} aria-hidden="true" className="shrink-0 text-brand" />
            <span className="min-w-0 flex-1 truncate">{location || 'All India'}</span>
            <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-muted" />
          </button>

          {locationOpen && (
            <div
              role="dialog"
              aria-label="Choose your location"
              className="absolute top-full left-0 mt-2 w-[280px] rounded-lg border border-line bg-white p-4 shadow-[0_18px_40px_-18px_rgba(26,36,51,0.35)]"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  applyLocation(draft);
                }}
                className="flex flex-col gap-3"
              >
                <label htmlFor="location-input" className="text-sm font-bold">
                  Show ads near
                </label>
                <input
                  id="location-input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="City or area, e.g. Bhopal"
                  autoFocus
                  className="min-h-11 rounded-lg border border-[#9db0c6] px-3 text-[15px] text-ink focus-visible:outline-2 focus-visible:outline-brand"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-10 flex-1 cursor-pointer rounded-full bg-brand text-sm font-bold text-white hover:bg-brand-dark"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLocation('')}
                    className="min-h-10 flex-1 cursor-pointer rounded-full border border-line text-sm font-bold text-ink hover:bg-tint"
                  >
                    All India
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* search: takes all the space the other items leave */}
        <form
          onSubmit={handleSearch}
          className="order-last flex min-w-0 basis-full items-center rounded-full border border-line bg-white py-1 pr-1 pl-5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30 md:order-none md:flex-1 md:basis-auto"
        >
          <input
            type="search"
            aria-label="Search ads"
            placeholder='Search "Cars"'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[16px] text-ink outline-none placeholder:text-muted"
          />
          <button
            type="submit"
            aria-label="Search"
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white hover:bg-brand-dark"
          >
            <Search size={18} aria-hidden="true" />
          </button>
        </form>

        {/* right side */}
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
          <IconLink to="/wishlist" icon={Heart} label="Wishlist" badge={wishlistCount} badgeNoun="saved" />
          <IconLink to="/chat" icon={MessageCircle} label="Chat" badge={unread} badgeNoun="unread" />

          {token ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
                aria-expanded={menuOpen}
                aria-controls="profile-menu"
                aria-label="Your account"
                title="Your account"
                className="grid size-10 cursor-pointer place-items-center rounded-full bg-tint text-brand ring-1 ring-line transition hover:ring-brand"
              >
                <User size={20} aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  id="profile-menu"
                  className="absolute top-full right-0 mt-2 w-64 rounded-lg border border-line bg-white p-2 shadow-[0_18px_40px_-18px_rgba(26,36,51,0.35)]"
                >
                  <div className="mb-1 border-b border-line px-3 pt-1 pb-3">
                    <p className="truncate font-bold text-ink">{user?.name || 'Your account'}</p>
                    {user?.email && <p className="truncate text-[13px] text-muted">{user.email}</p>}

                    

                  </div>

                  {/* <Link to="/cart" onClick={closeMenu} className={menuItem}>
                    <ShoppingCart size={18} aria-hidden="true" className="text-brand" />
                    Cart
                  </Link> */}
                  <Link to="/subscription" onClick={closeMenu} className={menuItem}>
                    <Crown size={18} aria-hidden="true" className="text-brand" />
                    Subscription
                  </Link>
                 <Link to="/my-ads" onClick={closeMenu} className={menuItem}>
  <Package size={18} aria-hidden="true" className="text-brand" />
  My Ads
</Link>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen((open) => !open)}
                    aria-expanded={settingsOpen}
                    aria-controls="settings-menu"
                    className={menuItem}
                  >
                    <Settings size={18} aria-hidden="true" className="text-brand" />
                    <span className="flex-1">Settings</span>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className={`text-muted transition ${settingsOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {settingsOpen && (
                    <div id="settings-menu" className="mt-0.5 ml-5 flex flex-col border-l border-line pl-2">
                      <Link to="/profile" onClick={closeMenu} className={menuItem}>
                      <UserPen size={18} aria-hidden="true" className="text-brand" />
                        Account settings
                      </Link>
                      <button type="button" onClick={handleLogout} className={menuItem}>
                        <LogOut size={18} aria-hidden="true" className="text-brand" />
                        Log out
                      </button>
                 
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex min-h-10 items-center rounded-full px-3 text-[15px] font-medium text-ink transition hover:bg-tint hover:text-brand"
            >
              Login
            </Link>
          )}

          <Link
            to="/post-ad"
            style={{
              border: '2px solid transparent',
              background:
                'linear-gradient(#fff, #fff) padding-box, linear-gradient(90deg, #ffc933, #1f66d1) border-box',
            }}
            className="ml-1 inline-flex min-h-10 items-center gap-1 rounded-full px-3.5 text-[15px] font-bold text-ink transition hover:shadow-md"
          >
            <Plus size={17} aria-hidden="true" />
            Post Ad
          </Link>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
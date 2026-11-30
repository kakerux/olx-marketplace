import { Link } from 'react-router-dom';
import { ArrowUp, MapPin, Plus } from 'lucide-react';

const POPULAR_LOCATIONS = ['Bhopal', 'Indore', 'Delhi', 'Mumbai', 'Bengaluru'];

const CATEGORIES = [
  { label: 'Cars', slug: 'cars' },
  { label: 'Bikes', slug: 'bikes' },
  { label: 'Mobiles', slug: 'mobiles' },
  { label: 'Electronics & Appliances', slug: 'electronics-appliances' },
  { label: 'Furniture', slug: 'furniture' },
];

const QUICK_LINKS = [
  { label: 'Home', to: '/home' },
  { label: 'Browse All Ads', to: '/search' },
  { label: 'Post an Ad', to: '/post-ad' },
  { label: 'My Wishlist', to: '/wishlist' },
  { label: 'Messages', to: '/chat' },
];

const Footer = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-auto border-t border-neutral-200 bg-neutral-100 text-neutral-900">
      {/* Main links section */}
      <div className="mx-auto max-w-[1200px] px-6 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand & CTA */}
          <div>
            <Link to="/home" className="inline-flex items-center gap-2 text-2xl font-black tracking-tight text-black">
              <span className="grid size-8 place-items-center rounded bg-black text-sm font-extrabold text-white">
                OLX
              </span>
              <span>Marketplace</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              Buy and sell cars, bikes, phones, electronics, and household items locally across India.
            </p>
            <Link
              to="/post-ad"
              className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-black px-5 text-sm font-bold text-white transition hover:bg-neutral-800"
            >
              <Plus size={16} aria-hidden="true" />
              Post Free Ad
            </Link>
          </div>

          {/* Popular Locations */}
          <div>
            <h3 className="text-xs font-extrabold tracking-wider text-black uppercase">
              Popular Locations
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-neutral-600">
              {POPULAR_LOCATIONS.map((city) => (
                <li key={city}>
                  <Link
                    to={`/search?location=${encodeURIComponent(city)}`}
                    className="inline-flex items-center gap-1.5 transition hover:text-black"
                  >
                    <MapPin size={13} aria-hidden="true" className="text-neutral-400" />
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Trending Categories */}
          <div>
            <h3 className="text-xs font-extrabold tracking-wider text-black uppercase">
              Trending Categories
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-neutral-600">
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    to={`/search?category=${cat.slug}`}
                    className="transition hover:text-black"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-extrabold tracking-wider text-black uppercase">
              Quick Links
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-neutral-600">
              {QUICK_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="transition hover:text-black">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom black copyright bar */}
      <div className="border-t border-neutral-800 bg-blue-900 text-neutral-400">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs">
          <p>
            &copy; {new Date().getFullYear()} <span className="font-semibold text-white">OLX Marketplace</span>. All rights reserved.
          </p>

          <div className="flex items-center gap-4">
            <span className="rounded border border-neutral-300 bg-white px-2.5 py-1 font-semibold text-black">
              India
            </span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-neutral-300 bg-white px-3 py-1 font-semibold text-black transition hover:bg-neutral-200"
            >
              Top <ArrowUp size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
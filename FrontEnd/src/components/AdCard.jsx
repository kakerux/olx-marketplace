// FrontEnd/src/components/AdCard.jsx
// One ad in a grid: <AdCard ad={ad} />
// Photo, wishlist heart, FEATURED badge for promoted ads, price with a gold bar, title, place.

import { Link } from 'react-router-dom';
import { Heart, ImageOff, MapPin } from 'lucide-react';
import { API_URL } from '../config';
import { useWishlist } from '../utils/localStore';
import { formatPrice, timeAgo } from '../utils/format';

const AdCard = ({ ad }) => {
  const { has, toggle } = useWishlist();
  const saved = has(ad._id);
  const cover = ad.images?.[0];
  const featured = ad.promotedUntil && new Date(ad.promotedUntil) > new Date();

  return (
    <article className="relative overflow-hidden rounded-lg border border-line bg-white transition hover:shadow-[0_14px_34px_-20px_rgba(26,36,51,0.5)]">
      <Link to={`/ads/${ad._id}`} className="block">
        <div className="relative aspect-[4/3] bg-tint">
          {cover ? (
            <img src={`${API_URL}${cover}`} alt="" className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-muted">
              <ImageOff size={30} aria-hidden="true" />
            </div>
          )}
          {featured && (
            <span className="absolute bottom-2.5 left-2.5 rounded bg-accent px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-ink uppercase">
              Featured
            </span>
          )}
        </div>

        <div className="m-3 border-l-4 border-accent pl-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[22px] leading-tight font-extrabold text-ink">{formatPrice(ad.price)}</p>
            <p className="shrink-0 text-[11px] tracking-wide text-muted uppercase">{timeAgo(ad.createdAt)}</p>
          </div>
          <p className="mt-1 line-clamp-2 text-[15px] text-ink">{ad.title}</p>
          <p className="mt-1.5 flex items-center gap-1 text-[13px] text-muted">
            <MapPin size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{ad.location}</span>
          </p>
        </div>
      </Link>

      {/* outside the link, so a click saves the ad instead of opening it */}
      <button
        type="button"
        onClick={() => toggle(ad._id)}
        aria-pressed={saved}
        aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute top-3 right-3 grid size-10 cursor-pointer place-items-center rounded-full bg-white shadow-md transition hover:scale-105"
      >
        <Heart size={20} aria-hidden="true" className={saved ? 'fill-brand text-brand' : 'text-ink'} />
      </button>
    </article>
  );
};

export default AdCard;
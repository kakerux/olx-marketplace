import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Heart, Trash2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import AdCard from '../components/AdCard';
import { errorClass } from '../components/formStyles';
import { API_URL } from '../config';
import { useWishlist } from '../utils/localStore';

const Wishlist = () => {
  const { ids, clear } = useWishlist();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    const token = localStorage.getItem('token');

    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    axios
      .get(`${API_URL}/wishlist`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (!ignore) setAds(res.data?.ads || []);
      })
      .catch(() => {
        if (!ignore) setError('Could not load your wishlist. Please try again.');
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // Keep the displayed list in sync when the user un-hearts a card on this page
  const visibleAds = ads.filter((ad) => ids.includes(ad._id));

  const handleClearAll = async () => {
    await clear();
    setAds([]);
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />

      <main className="mx-auto max-w-[1200px] px-6 pt-6 pb-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[28px] leading-tight font-medium">My Wishlist</h1>
            {!loading && visibleAds.length > 0 && (
              <p className="mt-1 text-sm text-muted">
                {visibleAds.length} saved {visibleAds.length === 1 ? 'ad' : 'ads'}
              </p>
            )}
          </div>

          {!loading && visibleAds.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold text-ink hover:bg-tint"
            >
              <Trash2 size={16} aria-hidden="true" />
              Clear all
            </button>
          )}
        </div>

        {loading && <p className="text-muted">Loading your saved ads...</p>}

        {error && (
          <p role="alert" className={errorClass}>
            {error}
          </p>
        )}

        {!loading && !error && visibleAds.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-10 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-tint text-brand">
              <Heart size={26} aria-hidden="true" />
            </div>
            <p className="mt-4 text-lg font-bold">Your wishlist is empty</p>
            <p className="mt-1 text-muted">
              Tap the heart icon on any ad to save it here for later.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/home"
                className="inline-flex min-h-11 items-center rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark"
              >
                Browse ads
              </Link>
              <Link
                to="/search"
                className="inline-flex min-h-11 items-center rounded-full border border-line px-6 font-bold text-ink hover:bg-tint"
              >
                Search
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && visibleAds.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {visibleAds.map((ad) => (
              <div key={ad._id} className="relative">
                <AdCard ad={ad} />
                {ad.status === 'sold' && (
                  <span className="pointer-events-none absolute top-3 left-3 rounded bg-ink/85 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white uppercase">
                    Sold
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Wishlist;
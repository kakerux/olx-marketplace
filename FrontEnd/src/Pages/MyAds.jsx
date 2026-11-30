// FrontEnd/src/Pages/MyAds.jsx

import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Navbar from '../components/Navbar';
import { errorClass } from '../components/formStyles';
import { API_URL } from '../config';
import { formatPrice, timeAgo } from '../utils/format';

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const EmptyListingsGraphic = () => (
  <svg
    viewBox="0 0 180 148"
    aria-hidden="true"
    className="mx-auto h-36 w-44 select-none"
  >
    {/* Yellow house (top-left) */}
    <g transform="translate(52 14) rotate(24)">
      <polygon points="0,16 19,0 38,16" fill="#111827" />
      <rect x="3" y="15" width="32" height="25" fill="#ffce32" />
      <rect x="14" y="25" width="9" height="15" fill="#111827" />
    </g>

    {/* Cyan card (top-right) */}
    <g transform="translate(106 24) rotate(-18)">
      <rect x="0" y="0" width="42" height="54" rx="2" fill="#23e5db" />
    </g>

    {/* Coral split circle (bottom-left) */}
    <g transform="translate(65 118)">
      <circle cx="0" cy="0" r="15" fill="#ff5636" />
      <path d="M 0,-15 A 15,15 0 0,0 0,15 Z" fill="#ff9e8a" />
    </g>

    {/* Bicycle */}
    <g transform="translate(22 36) rotate(22)">
      {/* Rear wheel */}
      <circle cx="28" cy="58" r="20" fill="#111827" />
      <circle cx="28" cy="58" r="8" fill="#ffffff" />

      {/* Front wheel */}
      <circle cx="96" cy="58" r="20" fill="#111827" />
      <circle cx="96" cy="58" r="8" fill="#ffffff" />

      {/* Frame */}
      <polyline
        points="28,58 54,32 82,32 58,58 28,58"
        fill="none"
        stroke="#1f66d1"
        strokeWidth="6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <line x1="54" y1="32" x2="58" y2="58" stroke="#1f66d1" strokeWidth="6" strokeLinecap="round" />
      <line x1="82" y1="24" x2="96" y2="58" stroke="#1f66d1" strokeWidth="6" strokeLinecap="round" />

      {/* Seat & handlebar */}
      <line x1="46" y1="26" x2="60" y2="26" stroke="#111827" strokeWidth="5" strokeLinecap="round" />
      <line x1="76" y1="22" x2="88" y2="22" stroke="#111827" strokeWidth="5" strokeLinecap="round" />
    </g>
  </svg>
);

const MyAds = () => {
  const location = useLocation();
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(location.state?.message || '');
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadAds = useCallback(() => {
    setLoading(true);
    setError('');
    axios
      .get(`${API_URL}/ads/mine`, { headers: authHeaders() })
      .then((res) => setAds(res.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your ads.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const handleMarkSold = async (adId) => {
    setError('');
    setFlash('');
    setBusyId(adId);
    try {
      await axios.patch(`${API_URL}/ads/${adId}/sold`, {}, { headers: authHeaders() });
      setAds((prev) =>
        prev.map((a) => (a._id === adId ? { ...a, status: 'sold', promotedUntil: null } : a))
      );
      setFlash('Ad marked as sold.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not mark ad as sold.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (adId) => {
    setError('');
    setFlash('');
    setBusyId(adId);
    try {
      await axios.delete(`${API_URL}/ads/${adId}`, { headers: authHeaders() });
      setAds((prev) => prev.filter((a) => a._id !== adId));
      setConfirmDeleteId(null);
      setFlash('Ad deleted.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete ad.');
    } finally {
      setBusyId(null);
    }
  };

  const now = new Date();

  return (
    <div className="bg-surface text-ink">
      <Navbar />

      <main className="mx-auto max-w-[1200px] px-4 pt-5 pb-12 sm:px-6">
        {/* Top Tab Header */}
        <div className="mb-6 flex items-center justify-between border-b border-line">
          <h1 className="border-b-[3px] border-brand px-1 pb-2.5 text-sm font-extrabold tracking-wide text-ink uppercase">
            Ads
          </h1>

          {!loading && ads.length > 0 && (
            <Link
              to="/post-ad"
              className="mb-2 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
            >
              <Plus size={15} aria-hidden="true" />
              Post ad
            </Link>
          )}
        </div>

        {error && (
          <p role="alert" className={`${errorClass} mb-4`}>
            {error}
          </p>
        )}

        {flash && (
          <p
            role="status"
            className="mb-4 rounded-lg border border-line bg-tint px-4 py-2.5 text-sm font-medium text-ink"
          >
            {flash}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-muted">Loading your ads...</p>
        ) : ads.length === 0 ? (
          <div className="mx-auto flex max-w-xs flex-col items-center py-8 text-center">
            <EmptyListingsGraphic />

            <h2 className="mt-4 text-base font-bold text-ink">
              You haven&apos;t listed anything yet
            </h2>
            <p className="mt-1.5 text-sm leading-snug text-muted">
              Let go of what you
              <br />
              don&apos;t use anymore
            </p>

            <Link
              to="/post-ad"
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded border-2 border-brand px-6 text-sm font-bold text-brand transition hover:bg-brand hover:text-white"
            >
              start selling
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ads.map((ad) => {
              const isFeatured = ad.promotedUntil && new Date(ad.promotedUntil) > now;
              const isSold = ad.status === 'sold';
              const isPending = ad.status === 'pending';
              const isRejected = ad.status === 'rejected';
              const rejectionReason = ad.rejectionReason || ad.rejectReason || ad.reason;
              const isBusy = busyId === ad._id;

              return (
                <article
                  key={ad._id}
                  className="flex flex-col overflow-hidden rounded-lg border border-line bg-white"
                >
                  <Link to={`/ads/${ad._id}`} className="relative block aspect-[4/3] bg-tint">
                    {ad.images?.[0] ? (
                      <img
                        src={`${API_URL}${ad.images[0]}`}
                        alt={ad.title}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="grid size-full place-items-center text-xs text-muted">No photo</div>
                    )}

                    {isFeatured && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-accent px-2 py-0.5 text-[11px] font-extrabold uppercase">
                        Featured
                      </span>
                    )}
                    {isSold && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-ink px-2 py-0.5 text-[11px] font-bold text-white uppercase">
                        Sold
                      </span>
                    )}
                    {isPending && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-white px-2 py-0.5 text-[11px] font-bold text-ink uppercase">
                        Pending
                      </span>
                    )}
                    {isRejected && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white uppercase">
                        Rejected
                      </span>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between border-l-4 border-accent p-3.5">
                    <div>
                      <p className="text-xl font-extrabold">{formatPrice(ad.price)}</p>
                      <Link
                        to={`/ads/${ad._id}`}
                        className="mt-0.5 block truncate text-[15px] text-ink hover:text-brand"
                      >
                        {ad.title}
                      </Link>

                      {isRejected && rejectionReason && (
                        <p className="mt-1.5 text-xs text-red-700">Reason: {rejectionReason}</p>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-muted">
                        <span className="truncate">{ad.location}</span>
                        <span className="shrink-0 uppercase">{timeAgo(ad.createdAt)}</span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-xs font-bold">
                        {confirmDeleteId === ad._id ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(ad._id)}
                              className="cursor-pointer text-red-600 hover:underline disabled:opacity-50"
                            >
                              {isBusy ? 'Deleting...' : 'Confirm delete'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer text-muted hover:text-ink"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            {ad.status === 'active' || ad.status === 'pending' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleMarkSold(ad._id)}
                                className="cursor-pointer text-brand hover:underline disabled:opacity-50"
                              >
                                {isBusy ? 'Updating...' : 'Mark as sold'}
                              </button>
                            ) : (
                              <Link to={`/ads/${ad._id}`} className="text-muted hover:text-ink">
                                View ad
                              </Link>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(ad._id)}
                              className="cursor-pointer text-red-600 hover:underline disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyAds;
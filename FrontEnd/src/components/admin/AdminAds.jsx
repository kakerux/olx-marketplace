import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Search, Trash2, X } from 'lucide-react';
import { API_URL } from '../../config';
import { formatPrice, timeAgo } from '../../utils/format';
import { errorClass } from '../formStyles';

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
const STATUS_TABS = ['pending', 'active', 'rejected', 'sold', 'all'];

const AdminAds = ({ onDenied }) => {
  const [status, setStatus] = useState('pending');
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ ads: [], total: 0, pages: 1, counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  // inline reject reason box
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadAds = useCallback(() => {
    setLoading(true);
    setError('');
    axios
      .get(`${API_URL}/admin/ads`, {
        headers: authHeaders(),
        params: { status, q: q || undefined, page, limit: 15 },
      })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.response?.status === 403) onDenied();
        else setError(err.response?.data?.message || 'Could not load ads.');
      })
      .finally(() => setLoading(false));
  }, [status, q, page, onDenied]);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setQ(searchInput.trim());
  };

  const updateStatus = async (adId, nextStatus, reason = '') => {
    setBusyId(adId);
    setError('');
    try {
      await axios.patch(
        `${API_URL}/admin/ads/${adId}/status`,
        { status: nextStatus, reason },
        { headers: authHeaders() }
      );
      setRejectingId(null);
      setRejectReason('');
      loadAds();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update ad status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (adId) => {
    if (!window.confirm('Permanently delete this ad and its photos?')) return;
    setBusyId(adId);
    setError('');
    try {
      await axios.delete(`${API_URL}/admin/ads/${adId}`, { headers: authHeaders() });
      loadAds();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete ad.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Status filter tabs + search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((s) => {
            const active = status === s;
            const count = s === 'all' ? null : data.counts?.[s] ?? 0;
            return (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-bold capitalize transition ${
                  active ? 'bg-ink text-white' : 'border border-line bg-white text-ink hover:bg-tint'
                }`}
              >
                {s} {count !== null && <span className="ml-1 opacity-75">({count})</span>}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ad title..."
              className="min-h-10 rounded-full border border-line bg-white pr-4 pl-9 text-sm outline-none focus:border-brand"
            />
          </div>
          <button
            type="submit"
            className="min-h-10 cursor-pointer rounded-full bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark"
          >
            Search
          </button>
        </form>
      </div>

      {error && <p role="alert" className={errorClass}>{error}</p>}
      {loading && <p className="text-muted">Loading ads...</p>}

      {!loading && data.ads.length === 0 && (
        <div className="rounded-xl border border-line bg-white p-8 text-center text-muted">
          No ads found in this view.
        </div>
      )}

      {/* Ad list */}
      <div className="space-y-3">
        {data.ads.map((ad) => (
          <div key={ad._id} className="rounded-xl border border-line bg-white p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="h-24 w-32 shrink-0 overflow-hidden rounded-lg bg-tint">
                {ad.images?.[0] ? (
                  <img src={`${API_URL}${ad.images[0]}`} alt="" className="size-full object-cover" />
                ) : (
                  <div className="grid size-full place-items-center text-xs text-muted">No photo</div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-tint px-2 py-0.5 text-xs font-bold uppercase text-ink">
                    {ad.status}
                  </span>
                  <span className="text-xs text-muted">{ad.category}</span>
                  <span className="text-xs text-muted">· {timeAgo(ad.createdAt)}</span>
                </div>

                <div className="mt-1 flex items-center gap-2">
                  <h3 className="truncate text-base font-bold text-ink">{ad.title}</h3>
                  <Link
                    to={`/ads/${ad._id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand hover:underline"
                    title="Open ad page"
                  >
                    <ExternalLink size={15} />
                  </Link>
                </div>

                <p className="mt-0.5 text-sm font-extrabold text-ink">
                  {formatPrice(ad.price)} <span className="font-normal text-muted">· {ad.location}</span>
                </p>
                <p className="mt-1 text-xs text-muted">
                  Seller: <span className="font-medium text-ink">{ad.seller?.name}</span>
                  {ad.seller?.email ? ` (${ad.seller.email})` : ''}
                </p>

                {ad.moderation?.reason && (
                  <p className="mt-2 rounded bg-red-50 px-2.5 py-1 text-xs text-red-700">
                    Reason: {ad.moderation.reason}
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {ad.status !== 'active' && ad.status !== 'sold' && (
                  <button
                    type="button"
                    disabled={busyId === ad._id}
                    onClick={() => updateStatus(ad._id, 'active')}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full bg-green-600 px-3.5 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    <Check size={14} /> Approve
                  </button>
                )}

                {ad.status !== 'rejected' && ad.status !== 'sold' && (
                  <button
                    type="button"
                    disabled={busyId === ad._id}
                    onClick={() => {
                      setRejectingId(rejectingId === ad._id ? null : ad._id);
                      setRejectReason('');
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-line bg-white px-3.5 text-xs font-bold text-ink hover:bg-tint disabled:opacity-50"
                  >
                    <X size={14} /> Reject
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyId === ad._id}
                  onClick={() => handleDelete(ad._id)}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-white px-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  title="Delete permanently"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Inline rejection reason input */}
            {rejectingId === ad._id && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <input
                  type="text"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Why is this ad being rejected? (required)"
                  maxLength={300}
                  className="min-h-9 flex-1 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                />
                <button
                  type="button"
                  disabled={!rejectReason.trim() || busyId === ad._id}
                  onClick={() => updateStatus(ad._id, 'rejected', rejectReason.trim())}
                  className="min-h-9 cursor-pointer rounded-lg bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Confirm Reject
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Pagination */}
      {data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="min-h-9 cursor-pointer rounded-full border border-line bg-white px-4 text-sm font-bold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-muted">
            Page {page} of {data.pages}
          </span>
          <button
            type="button"
            disabled={page >= data.pages}
            onClick={() => setPage((p) => p + 1)}
            className="min-h-9 cursor-pointer rounded-full border border-line bg-white px-4 text-sm font-bold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminAds;
// FrontEnd/src/components/AdDetails.jsx   (opened at /ads/:id)

import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Heart, MapPin, MessageCircle, Phone, Share2, ShieldCheck, Trash2, Zap } from 'lucide-react';
import Navbar from './Navbar';
import Breadcrumb from './Breadcrumb';
import ImageGallery from './ImageGallery';
import AdCard from './AdCard';
import { errorClass } from './formStyles';
import { API_URL } from '../config';
import { useWishlist } from '../utils/localStore';
import { formatPrice, timeAgo } from '../utils/format';

const card = 'rounded-lg border border-line bg-white';

const readError = (err, fallback) => {
  const data = err.response?.data;
  return (typeof data === 'string' ? data : data?.message) || fallback;
};

const postedText = (iso) => {
  const when = timeAgo(iso);
  return /^(Today|Yesterday)$|ago$/.test(when) ? `Posted ${when.toLowerCase()}` : `Posted on ${when}`;
};

const AdDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem('token');
  const { has, toggle } = useWishlist();

  const [ad, setAd] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | missing | error
  const [similar, setSimilar] = useState([]);
  const [viewerId, setViewerId] = useState(null);
  const [phone, setPhone] = useState({ value: '', loading: false, error: '', upgradeNeeded: false });
  const [copied, setCopied] = useState(false);

  // Seller action states
  const [markingSold, setMarkingSold] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [ownerError, setOwnerError] = useState('');

  useEffect(() => {
    let ignore = false;
    setStatus('loading');
    setAd(null);
    setSimilar([]);
    setPhone({ value: '', loading: false, error: '', upgradeNeeded: false });
    setConfirmDelete(false);
    setOwnerError('');
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);

    axios
      .get(`${API_URL}/ads/${id}`)
      .then((res) => {
        if (ignore) return;
        setAd(res.data);
        setStatus('ready');
      })
      .catch((err) => !ignore && setStatus(err.response?.status === 404 ? 'missing' : 'error'));

    return () => {
      ignore = true;
    };
  }, [id]);

  useEffect(() => {
    if (!ad?.category) return undefined;
    let ignore = false;
    axios
      .get(`${API_URL}/ads`, { params: { category: ad.category.slug, exclude: ad._id, limit: 4 } })
      .then((res) => !ignore && setSimilar(res.data.filter((a) => a._id !== ad._id).slice(0, 4)))
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [ad]);

  useEffect(() => {
    if (!token) return undefined;
    let ignore = false;
    axios
      .get(`${API_URL}/profile`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => !ignore && setViewerId(res.data.id))
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [token]);

  useEffect(() => {
    if (!ad) return undefined;
    const previous = document.title;
    document.title = `${ad.title} | OLX`;
    return () => {
      document.title = previous;
    };
  }, [ad]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const goToLogin = (message) =>
    navigate('/login', { replace: false, state: { from: location, message } });

  const showPhone = async () => {
    if (!token) return goToLogin('Please log in to see the phone number.');
    setPhone({ value: '', loading: true, error: '', upgradeNeeded: false });
    try {
      const res = await axios.get(`${API_URL}/ads/${id}/phone`, { headers: { Authorization: `Bearer ${token}` } });
      setPhone({ value: res.data.phone, loading: false, error: '', upgradeNeeded: false });
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        return goToLogin('Please log in again to see the phone number.');
      }
      const code = err.response?.data?.code;
      setPhone({
        value: '',
        loading: false,
        error: readError(err, 'Could not load the phone number.'),
        upgradeNeeded: code === 'subscription-required',
      });
    }
    return undefined;
  };

  const handleMarkSold = async () => {
    if (!token || !ad) return;
    setOwnerError('');
    setMarkingSold(true);
    try {
      await axios.patch(`${API_URL}/ads/${ad._id}/sold`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setAd((prev) => ({ ...prev, status: 'sold', promotedUntil: null }));
    } catch (err) {
      setOwnerError(readError(err, 'Could not mark this ad as sold.'));
    } finally {
      setMarkingSold(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !ad) return;
    setOwnerError('');
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/ads/${ad._id}`, { headers: { Authorization: `Bearer ${token}` } });
      navigate('/my-ads', { replace: true, state: { message: 'Ad deleted.' } });
    } catch (err) {
      setOwnerError(readError(err, 'Could not delete this ad.'));
      setDeleting(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  };

  if (status !== 'ready') {
    return (
      <div className="min-h-screen bg-surface text-ink">
        <Navbar />
        <main className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
          {status === 'loading' && <p className="text-muted">Loading ad...</p>}
          {status === 'error' && (
            <p role="alert" className={errorClass}>
              Could not load this ad. Check that the backend is running and the /ads route is mounted.
            </p>
          )}
          {status === 'missing' && (
            <div className={`${card} mx-auto max-w-[560px] p-8 text-center`}>
              <h1 className="text-2xl font-bold">This ad isn&apos;t available</h1>
              <p className="mt-2 text-muted">It may have been removed, or the link is wrong.</p>
              <Link
                to="/search"
                className="mt-5 inline-flex min-h-11 items-center rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark"
              >
                Browse ads
              </Link>
            </div>
          )}
        </main>
      </div>
    );
  }

  const saved = has(ad._id);
  const sold = ad.status === 'sold';
  const mine = Boolean(viewerId) && String(viewerId) === String(ad.seller._id);
  const featured = ad.promotedUntil && new Date(ad.promotedUntil) > new Date();
  const memberSince = ad.seller.memberSince
    ? new Date(ad.seller.memberSince).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '';

  const crumbs = [
    { label: 'Home', to: '/home' },
    ...ad.breadcrumb.map((c) => ({ label: c.name, to: `/search?category=${c.slug}` })),
    { label: ad.title },
  ];

  const iconButton =
    'grid size-10 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink transition hover:border-brand hover:text-brand';

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />

      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
        <Breadcrumb items={crumbs} />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* ---- left: photos, details, description ---- */}
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <ImageGallery key={ad._id} images={ad.images} title={ad.title} />

            <section aria-labelledby="details-heading" className={`${card} p-5`}>
              <h2 id="details-heading" className="mb-3 text-lg font-bold">
                Details
              </h2>
              <div className="mb-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-tint px-3 py-1 text-[13px] font-bold text-brand">
                  {ad.condition === 'new' ? 'New' : 'Used'}
                </span>
                {ad.category && (
                  <Link
                    to={`/search?category=${ad.category.slug}`}
                    className="rounded-full bg-tint px-3 py-1 text-[13px] font-bold text-brand hover:underline"
                  >
                    {ad.category.name}
                  </Link>
                )}
              </div>
              {ad.details.length > 0 && (
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                  {ad.details.map((d) => (
                    <div key={d.label}>
                      <dt className="text-[13px] text-muted">{d.label}</dt>
                      <dd className="font-medium">{d.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            <section aria-labelledby="description-heading" className={`${card} p-5`}>
              <h2 id="description-heading" className="mb-3 text-lg font-bold">
                Description
              </h2>
              <p className="whitespace-pre-line">{ad.description}</p>
            </section>
          </div>

          {/* ---- right: price, seller, safety ---- */}
          <aside className="flex w-full flex-col gap-4 lg:sticky lg:top-24 lg:w-[340px] lg:shrink-0">
            <div className={`${card} flex flex-col gap-3 p-5`}>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[32px] leading-tight font-extrabold">{formatPrice(ad.price)}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => toggle(ad._id)}
                    aria-pressed={saved}
                    aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
                    className={iconButton}
                  >
                    <Heart size={20} aria-hidden="true" className={saved ? 'fill-brand text-brand' : ''} />
                  </button>
                  <button type="button" onClick={copyLink} aria-label="Copy link to this ad" className={iconButton}>
                    <Share2 size={19} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <h1 className="text-lg leading-snug font-medium">{ad.title}</h1>

              {(featured || sold) && (
                <div className="flex gap-2">
                  {featured && (
                    <span className="rounded bg-accent px-2 py-0.5 text-[11px] font-extrabold tracking-wide uppercase">
                      Featured
                    </span>
                  )}
                  {sold && (
                    <span className="rounded bg-ink px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
                      Sold
                    </span>
                  )}
                </div>
              )}

              <p className="flex items-center gap-1.5 text-sm text-muted">
                <MapPin size={16} aria-hidden="true" className="shrink-0" />
                {ad.location}
              </p>
              <p className="text-sm text-muted">{postedText(ad.createdAt)}</p>
              {copied && (
                <p role="status" className="text-sm font-bold text-brand">
                  Link copied
                </p>
              )}

              {/* Seller Controls when viewing your own ad */}
              {mine && (
                <div className="mt-1 space-y-2.5 rounded-xl border border-line bg-tint/60 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold tracking-wide text-muted uppercase">Your Listing</span>
                    <Link to="/my-ads" className="font-bold text-brand hover:underline">
                      Manage all ads &rarr;
                    </Link>
                  </div>

                  {ownerError && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {ownerError}
                    </p>
                  )}

                  {!sold && ad.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={markingSold}
                      onClick={handleMarkSold}
                      className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-4 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-50"
                    >
                      <CheckCircle2 size={15} aria-hidden="true" />
                      {markingSold ? 'Updating...' : 'Mark as Sold'}
                    </button>
                  )}

                  {!sold && !featured && ad.status !== 'rejected' && (
                    <Link
                      to="/subscription"
                      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-xs font-bold text-ink transition hover:brightness-95"
                    >
                      <Zap size={15} aria-hidden="true" />
                      Boost Ad
                    </Link>
                  )}

                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-4 text-xs font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      Delete Ad
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="min-h-10 flex-1 cursor-pointer rounded-full bg-red-600 px-3 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                      >
                        {deleting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-10 cursor-pointer rounded-full border border-line bg-white px-3.5 text-xs font-bold text-ink hover:bg-tint"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}

              {sold && !mine && (
                <p className="rounded-md bg-tint px-3 py-2.5 text-sm font-medium">This item has been sold.</p>
              )}

              {!sold && !mine && (
                <div className="flex flex-col gap-2.5">
                  <Link
                    to={`/chat?ad=${ad._id}`}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-5 font-bold text-white transition hover:bg-brand-dark"
                  >
                    <MessageCircle size={19} aria-hidden="true" />
                    Chat with seller
                  </Link>

                  {phone.value ? (
                    <a
                      href={`tel:${phone.value.replace(/\s+/g, '')}`}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-5 font-bold text-ink transition hover:brightness-95"
                    >
                      <Phone size={19} aria-hidden="true" />
                      Call {phone.value}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={showPhone}
                      disabled={phone.loading}
                      className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-5 font-bold text-ink transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Phone size={19} aria-hidden="true" />
                      {phone.loading ? 'Loading...' : 'Show phone number'}
                    </button>
                  )}

                  {phone.error && (
                    <div role="alert" className="rounded-lg border border-line bg-tint p-3 text-sm text-[#7a1a1f]">
                      <p>{phone.error}</p>
                      {phone.upgradeNeeded && (
                        <Link
                          to="/subscription"
                          className="mt-2.5 inline-flex min-h-9 items-center rounded-full bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
                        >
                          Upgrade Membership
                        </Link>
                      )}
                    </div>
                  )}

                  <Link
                    to={`/chat?ad=${ad._id}&offer=1`}
                    className="inline-flex min-h-12 items-center justify-center rounded-full border-2 border-brand px-5 font-bold text-brand transition hover:bg-tint"
                  >
                    Make an offer
                  </Link>
                </div>
              )}
            </div>

            <div className={`${card} flex items-center gap-3 p-5`}>
              <span
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-full bg-tint text-xl font-bold text-brand"
              >
                {(ad.seller.name || 'S')[0].toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-bold">{ad.seller.name}</h2>
                  {ad.seller.badge && (
                    <span className="rounded-full bg-butter px-2.5 py-0.5 text-[11px] font-extrabold text-[#5b4a12]">
                      {ad.seller.badge}
                    </span>
                  )}
                </div>
                {memberSince && <p className="text-[13px] text-muted">Member since {memberSince}</p>}
              </div>
            </div>

            <div className="rounded-lg border border-butter-line bg-butter p-5">
              <h2 className="mb-2 flex items-center gap-2 text-base font-bold">
                <ShieldCheck size={19} aria-hidden="true" />
                Safety tips
              </h2>
              <ul className="list-disc pl-5 text-sm text-[#5b4a12]">
                <li>Meet in a public place.</li>
                <li>Check the item before you pay.</li>
                <li>Never pay in advance or share OTPs.</li>
              </ul>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section aria-labelledby="similar-heading" className="mt-10">
            <h2 id="similar-heading" className="mb-5 text-[24px] font-medium">
              Similar ads
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {similar.map((a) => (
                <AdCard key={a._id} ad={a} />
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default AdDetails;
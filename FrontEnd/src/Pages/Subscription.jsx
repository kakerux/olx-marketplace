// FrontEnd/src/pages/Subscription.jsx

import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Check, Crown, Sparkles, Zap } from 'lucide-react';
import Navbar from '../components/Navbar';
import { errorClass } from '../components/formStyles';
import { API_URL, RAZORPAY_KEY_ID } from '../config';
import { formatPrice } from '../utils/format';

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PLAN_PERKS = {
  free: ['Up to 3 active ads', 'Standard search placement', 'Direct buyer chat'],
  pro: [
    'Unlock seller phone numbers & direct calling',
    'Up to 15 active ads',
    '3 Featured Ad Boosts (7 days each)',
    'Top placement in Home & Search',
    'Pro Member badge on your profile',
  ],
  business: [
    'Unlock seller phone numbers & direct calling',
    'Unlimited active ads',
    '10 Featured Ad Boosts (14 days each)',
    'Top placement in Home & Search',
    'Verified Dealer badge on your profile',
  ],
};

const Subscription = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingPlanId, setPayingPlanId] = useState(null);
  const [boostingId, setBoostingId] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const loadStatus = useCallback(() => {
    setLoading(true);
    setError('');
    axios
      .get(`${API_URL}/subscription`, { headers: authHeaders() })
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load membership details.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleUpgrade = async (planId) => {
    setError('');
    setReceipt(null);
    setPayingPlanId(planId);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load Razorpay checkout. Check your internet connection.');
        setPayingPlanId(null);
        return;
      }

      // 1. Create Razorpay Order on backend
      const { data: orderData } = await axios.post(
        `${API_URL}/subscription/order`,
        { planId },
        { headers: authHeaders() }
      );

      // 2. Open Razorpay Test Mode Checkout popup
      const options = {
        key: RAZORPAY_KEY_ID || orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'OLX Marketplace',
        description: `${orderData.plan.name} Membership (30 Days)`,
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        theme: { color: '#1f66d1' },
        handler: async (response) => {
          try {
            // 3. Verify payment signature on backend & activate plan
            const { data: verifyRes } = await axios.post(
              `${API_URL}/subscription/verify`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                planId,
              },
              { headers: authHeaders() }
            );
            setReceipt(verifyRes);
            loadStatus();
          } catch (verifyErr) {
            setError(verifyErr.response?.data?.message || 'Payment verification failed.');
          } finally {
            setPayingPlanId(null);
          }
        },
        modal: {
          ondismiss: () => setPayingPlanId(null),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed in Razorpay.');
        setPayingPlanId(null);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not initiate payment.');
      setPayingPlanId(null);
    }
  };

  const handleBoost = async (adId) => {
    setError('');
    setBoostingId(adId);
    try {
      await axios.post(`${API_URL}/subscription/boost/${adId}`, {}, { headers: authHeaders() });
      loadStatus();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not boost this ad.');
    } finally {
      setBoostingId(null);
    }
  };

  const currentPlanId = data?.plan?.id || 'free';

  return (
    <div className="min-h-screen bg-surface text-ink">
      <Navbar />

      <main className="mx-auto max-w-[1200px] px-6 pt-6 pb-16">
        <div className="mb-6">
          <h1 className="text-[28px] leading-tight font-bold">Membership Plans</h1>
          <p className="mt-1 text-sm text-muted">
            Post more ads, earn a trusted seller badge, and boost your listings to the top of search results.
          </p>
        </div>

        {error && (
          <p role="alert" className={`${errorClass} mb-5`}>
            {error}
          </p>
        )}

        {/* Razorpay Demo Payment Receipt Banner */}
        {receipt && (
          <div className="mb-6 rounded-xl border border-green-300 bg-green-50 p-5 text-green-950">
            <div className="flex items-center gap-2 text-base font-extrabold text-green-800">
              <Check size={20} />
              Payment Processed — {receipt.plan.name} Activated!
            </div>
            <p className="mt-1 text-sm">
              Your plan is active until{' '}
              <span className="font-bold">{new Date(receipt.planExpiresAt).toLocaleDateString('en-IN')}</span> with{' '}
              <span className="font-bold">{receipt.featuredCredits} Featured Boosts</span>.
            </p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-green-900">
              <span>
                <strong>Razorpay Payment ID:</strong> {receipt.paymentId}
              </span>
              <span>
                <strong>Order ID:</strong> {receipt.orderId}
              </span>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-muted">Loading membership details...</p>
        ) : (
          data && (
            <>
              {/* Current Plan Summary Bar */}
              <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-5">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-full bg-butter text-ink">
                    <Crown size={22} />
                  </div>
                  <div>
                    <p className="text-xs font-bold tracking-wide text-muted uppercase">Current Plan</p>
                    <p className="text-lg font-extrabold text-ink">
                      {data.plan.name}
                      {data.planExpiresAt && (
                        <span className="ml-2 text-xs font-normal text-muted">
                          (Valid till {new Date(data.planExpiresAt).toLocaleDateString('en-IN')})
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-6 text-sm">
                  <div>
                    <p className="text-xs text-muted">Active Ads</p>
                    <p className="font-extrabold text-ink">
                      {data.activeAdCount} / {data.plan.maxAds >= 9999 ? 'Unlimited' : data.plan.maxAds}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Featured Boosts Left</p>
                    <p className="font-extrabold text-ink">{data.featuredCredits}</p>
                  </div>
                </div>
              </div>

              {/* 3 Membership Cards */}
              <div className="grid gap-6 md:grid-cols-3">
                {data.plans.map((plan) => {
                  const isCurrent = currentPlanId === plan.id;
                  const isPopular = plan.id === 'pro';

                  return (
                    <div
                      key={plan.id}
                      className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 ${
                        isPopular ? 'border-2 border-brand shadow-sm' : 'border-line'
                      }`}
                    >
                      {isPopular && (
                        <span className="absolute -top-3 right-5 rounded-full bg-accent px-3 py-0.5 text-[11px] font-extrabold tracking-wide text-ink uppercase">
                          Most Popular
                        </span>
                      )}

                      <div>
                        <h2 className="text-xl font-extrabold text-ink">{plan.name}</h2>
                        <p className="mt-2 flex items-baseline gap-1">
                          <span className="text-3xl font-black text-ink">
                            {plan.price === 0 ? 'Free' : `₹${plan.price}`}
                          </span>
                          {plan.price > 0 && <span className="text-sm text-muted">/ 30 days</span>}
                        </p>

                        <ul className="mt-5 space-y-2.5 text-sm text-ink">
                          {(PLAN_PERKS[plan.id] || []).map((perk) => (
                            <li key={perk} className="flex items-start gap-2">
                              <Check size={16} className="mt-0.5 shrink-0 text-brand" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-6 pt-4">
                        {plan.id === 'free' ? (
                          <button
                            type="button"
                            disabled
                            className="min-h-11 w-full rounded-full border border-line bg-tint text-sm font-bold text-muted"
                          >
                            {isCurrent ? 'Current Plan' : 'Default Tier'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={payingPlanId === plan.id}
                            onClick={() => handleUpgrade(plan.id)}
                            className="min-h-11 w-full cursor-pointer rounded-full bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-50"
                          >
                            {payingPlanId === plan.id
                              ? 'Opening Razorpay...'
                              : isCurrent
                                ? `Renew ${plan.name} (₹${plan.price})`
                                : `Upgrade for ₹${plan.price}`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-muted">
                Test Mode tip: Inside Razorpay checkout, pick <strong>UPI</strong> and enter{' '}
                <code className="rounded bg-tint px-1.5 py-0.5 font-mono text-ink">success@razorpay</code> to simulate a successful payment without real money.
              </p>

              {/* Boost Your Active Ads */}
              {data.myAds.length > 0 && (
                <section className="mt-12" aria-labelledby="boost-heading">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 id="boost-heading" className="text-xl font-bold text-ink">
                        Boost Your Active Ads
                      </h2>
                      <p className="text-xs text-muted">
                        Use your Featured Boosts ({data.featuredCredits} available) to pin an ad to the top with a FEATURED badge.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {data.myAds.map((ad) => {
                      const isFeatured = ad.promotedUntil && new Date(ad.promotedUntil) > new Date();
                      return (
                        <div
                          key={ad._id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-tint">
                              {ad.images?.[0] && (
                                <img src={`${API_URL}${ad.images[0]}`} alt="" className="size-full object-cover" />
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-ink">{ad.title}</p>
                                {isFeatured && (
                                  <span className="inline-flex items-center gap-1 rounded bg-accent px-2 py-0.5 text-[10px] font-extrabold text-ink uppercase">
                                    <Sparkles size={11} /> Featured
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-extrabold text-ink">{formatPrice(ad.price)}</p>
                              {isFeatured && (
                                <p className="text-xs text-muted">
                                  Featured until {new Date(ad.promotedUntil).toLocaleDateString('en-IN')}
                                </p>
                              )}
                            </div>
                          </div>

                          {!isFeatured && (
                            <button
                              type="button"
                              disabled={data.featuredCredits <= 0 || boostingId === ad._id}
                              onClick={() => handleBoost(ad._id)}
                              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-ink px-4 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Zap size={14} />
                              {boostingId === ad._id ? 'Boosting...' : `Boost Ad (${data.plan.boostDays || 7} days)`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
};

export default Subscription;
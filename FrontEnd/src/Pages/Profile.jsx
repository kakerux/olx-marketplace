// FrontEnd/src/Pages/Profile.jsx

import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { errorClass } from '../components/formStyles';
import { API_URL } from '../config';
import { useSavedLocation } from '../utils/localStore';

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const inputClass =
  'min-h-11 w-full rounded border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-brand disabled:cursor-not-allowed disabled:bg-tint disabled:text-muted';

const Profile = () => {
  const [, setSavedLocation] = useSavedLocation();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    city: '',
    showPhone: true,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    axios
      .get(`${API_URL}/profile`, { headers: authHeaders() })
      .then((res) => {
        if (ignore) return;
        setProfile(res.data);
        setForm({
          name: res.data.name || '',
          phone: res.data.phone || '',
          city: res.data.city || '',
          showPhone: res.data.showPhone !== false,
        });
      })
      .catch((err) => !ignore && setError(err.response?.data?.message || 'Could not load your profile.'))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, []);

  const updateField = (key, value) => {
    setSavedMessage('');
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMessage('');
    setSaving(true);

    try {
      const res = await axios.patch(`${API_URL}/profile`, form, { headers: authHeaders() });
      const updated = res.data.profile;
      setProfile(updated);
      setForm({
        name: updated.name || '',
        phone: updated.phone || '',
        city: updated.city || '',
        showPhone: updated.showPhone !== false,
      });

      setSavedLocation(updated.city || '');
      setSavedMessage(res.data.message || 'Profile updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your changes.');
    } finally {
      setSaving(false);
    }
  };

  const memberSince = profile?.memberSince
    ? new Date(profile.memberSince).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '';

  return (
    <div className="bg-surface text-ink">
      <Navbar />

      <main className="mx-auto max-w-[1200px] px-4 pt-5 pb-12 sm:px-6">
        {/* Top Tab Header matching MyAds */}
        <div className="mb-6 flex items-center justify-between border-b border-line">
          <h1 className="border-b-[3px] border-brand px-1 pb-2.5 text-sm font-extrabold tracking-wide text-ink uppercase">
            Profile
          </h1>

          <Link to="/my-ads" className="mb-2 text-xs font-bold text-brand hover:underline">
            My ads &rarr;
          </Link>
        </div>

        {error && (
          <p role="alert" className={`${errorClass} mb-4`}>
            {error}
          </p>
        )}

        {savedMessage && (
          <p
            role="status"
            className="mb-4 rounded-lg border border-line bg-tint px-4 py-2.5 text-sm font-medium text-ink"
          >
            {savedMessage}
          </p>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-muted">Loading profile...</p>
        ) : (
          profile && (
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
              {/* Left Summary Card */}
              <aside className="w-full rounded-lg border border-line bg-white p-5 lg:w-[290px] lg:shrink-0">
                <div className="flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="grid size-14 shrink-0 place-items-center rounded-full bg-tint text-xl font-bold text-brand"
                  >
                    {(profile.name || 'U')[0].toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-ink">{profile.name}</h2>
                    <p className="truncate text-xs text-muted">{profile.email}</p>
                    {memberSince && (
                      <p className="mt-0.5 text-xs text-muted">Member since {memberSince}</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted">Membership</span>
                    <span className="font-bold text-ink">{profile.plan?.name || 'Free'}</span>
                  </div>

                  {profile.plan?.badge && (
                    <span className="mt-2 inline-block rounded-full bg-butter px-2.5 py-0.5 text-[11px] font-extrabold text-[#5b4a12]">
                      {profile.plan.badge}
                    </span>
                  )}

                  {profile.plan?.id !== 'free' && (
                    <p className="mt-1.5 text-xs text-muted">
                      {profile.featuredCredits} Featured Boost{profile.featuredCredits === 1 ? '' : 's'} left
                    </p>
                  )}

                  <Link
                    to="/subscription"
                    className="mt-3.5 inline-flex min-h-9 w-full items-center justify-center rounded border-2 border-brand px-4 text-xs font-bold text-brand transition hover:bg-brand hover:text-white"
                  >
                    {profile.plan?.id === 'free' ? 'Upgrade membership' : 'Manage membership'}
                  </Link>
                </div>
              </aside>

              {/* Right Edit Form */}
              <form
                onSubmit={handleSubmit}
                className="min-w-0 flex-1 rounded-lg border border-line bg-white p-5 sm:p-6"
              >
                <div className="border-l-4 border-accent pl-3">
                  <h2 className="text-lg font-bold text-ink">Edit profile</h2>
                  <p className="text-xs text-muted">
                    Update your name, default location, and phone visibility.
                  </p>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-name" className="mb-1.5 block text-xs font-bold text-ink">
                      Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={form.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile-email" className="mb-1.5 block text-xs font-bold text-ink">
                      Email
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      value={profile.email}
                      disabled
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile-city" className="mb-1.5 block text-xs font-bold text-ink">
                      Default city
                    </label>
                    <input
                      id="profile-city"
                      type="text"
                      maxLength={80}
                      placeholder="e.g. Bhopal"
                      value={form.city}
                      onChange={(e) => updateField('city', e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-bold text-ink">
                      Contact phone
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      maxLength={20}
                      placeholder="e.g. +91 98765 43210"
                      value={form.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Phone Privacy Row */}
                <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-line bg-tint/50 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-ink">Show my phone number on ads</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {form.showPhone
                        ? 'Pro & Business members can view your number and call you.'
                        : 'Hidden on all ads. Buyers can only contact you via chat.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.showPhone}
                    aria-label="Show my phone number on ads"
                    onClick={() => updateField('showPhone', !form.showPhone)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition ${
                      form.showPhone ? 'bg-brand' : 'bg-neutral-300'
                    }`}
                  >
                    <span
                      className={`inline-block size-4 transform rounded-full bg-white transition ${
                        form.showPhone ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {form.showPhone && !form.phone.trim() && (
                  <p className="mt-2 text-xs text-muted">
                    Add a contact phone number above so paid buyers can call you on your listings.
                  </p>
                )}

                <div className="mt-6 flex items-center justify-end border-t border-line pt-4">
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-10 cursor-pointer rounded-60 bg-brand px-6 text-sm font-bold text-white transition hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save changes'}
                  </button>
                </div>
              </form>
            </div>
          )
        )}
      </main>
    </div>
  );
};

export default Profile;
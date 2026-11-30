import { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, MessageCircle, ShieldCheck, Tag, User } from 'lucide-react';
import { API_URL } from '../config';

const inputClass =
  'min-h-11 w-full rounded-xl border border-neutral-300 bg-white pr-4 pl-10 text-sm text-ink placeholder:text-muted transition outline-none focus:border-brand focus:ring-2 focus:ring-brand/15';

const HIGHLIGHTS = [
  {
    icon: Tag,
    title: 'Post free ads in under a minute',
    desc: 'List cars, bikes, phones, and household items with smart price suggestions.',
  },
  {
    icon: MessageCircle,
    title: 'Chat and negotiate directly',
    desc: 'Message local buyers and sellers in real time without sharing your number first.',
  },
  {
    icon: ShieldCheck,
    title: 'Save your favourites anywhere',
    desc: 'Sync your wishlist across devices and pick up right where you left off.',
  },
];

const SignUp = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { name, email, password } = formData;
      await axios.post(`${API_URL}/signup`, { name, email, password });
      navigate('/login', { state: { message: 'Account created. Log in to continue.' } });
    } catch (err) {
      const data = err.response?.data;
      setError(
        (typeof data === 'string' ? data : data?.message) ||
          'Could not create your account. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col items-center justify-center bg-neutral-50/70 px-4 py-12 sm:px-6">
      <div className="w-full max-w-[960px]">
        {/* Top Navigation Row */}
        <div className="mb-5 flex items-center justify-between">
          <Link to="/home" className="inline-flex items-center gap-2 text-2xl font-black tracking-tight text-ink">
            <span className="grid size-9 place-items-center rounded-lg bg-brand text-sm font-extrabold text-white">
              OLX
            </span>
            <span>Marketplace</span>
          </Link>

          <Link
            to="/home"
            className="inline-flex items-center gap-1 text-xs font-bold text-muted transition hover:text-brand"
          >
            Explore ads first <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {/* Split Card */}
        <main className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_40px_-24px_rgba(17,24,39,0.25)] lg:grid-cols-12">
          {/* Left Showcase Panel */}
          <aside className="flex flex-col justify-between bg-ink p-7 text-white sm:p-9 lg:col-span-5">
            <div>
              <span className="inline-block rounded bg-accent px-2.5 py-0.5 text-[11px] font-extrabold tracking-wider text-ink uppercase">
                Free Forever
              </span>
              <h2 className="mt-4 text-2xl leading-snug font-extrabold">
                Buy and sell locally with zero hassle.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-neutral-300">
                Join thousands of buyers and sellers across India discovering great deals every day.
              </p>

              <ul className="mt-7 space-y-5">
                {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
                  <li key={title} className="flex items-start gap-3">
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-white/10 text-accent">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-white">{title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 border-t border-white/10 pt-4 text-xs text-neutral-400">
              Already registered?{' '}
              <Link to="/login" className="font-bold text-accent hover:underline">
                Log in here &rarr;
              </Link>
            </div>
          </aside>

          {/* Right Registration Form */}
          <div className="p-7 sm:p-9 lg:col-span-7">
            <div className="border-l-4 border-accent pl-3.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">Create your account</h1>
              <p className="mt-1 text-sm text-muted">Fill in your details below—it takes less than a minute.</p>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-bold tracking-wide text-ink uppercase">
                  Full name
                </label>
                <div className="relative">
                  <User
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Nishant Thakur"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-bold tracking-wide text-ink uppercase">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-bold tracking-wide text-ink uppercase">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="new-password"
                    placeholder="Min. 6 characters"
                    minLength={6}
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded p-1 text-muted transition hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm" className="mb-1.5 block text-xs font-bold tracking-wide text-ink uppercase">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="confirm"
                    type={showPassword ? 'text' : 'password'}
                    name="confirm"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={formData.confirm}
                    onChange={handleChange}
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="mt-1 flex cursor-pointer items-start gap-2.5 text-xs text-muted sm:col-span-2">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  required
                  className="mt-0.5 size-4 shrink-0 rounded accent-brand"
                />
                <span>I am 18 or older and agree to the OLX Marketplace terms of use and community guidelines.</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 min-h-11 w-full cursor-pointer rounded-full bg-brand px-6 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
              >
                {loading ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-brand hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

export default SignUp;
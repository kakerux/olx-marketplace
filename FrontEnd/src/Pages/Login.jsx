import { useState } from 'react';
import axios from 'axios';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { API_URL } from '../config';

const inputClass =
  'min-h-11 w-full rounded-xl border border-neutral-300 bg-white pr-4 pl-10 text-sm text-ink placeholder:text-muted transition outline-none focus:border-brand focus:ring-2 focus:ring-brand/15';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const successMessage = location.state?.message;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/login`, formData);

      if (res.data.token) localStorage.setItem('token', res.data.token);

      const role = String(res.data.role ?? res.data.user?.role ?? '').trim().toLowerCase();
      const from = location.state?.from?.pathname;
      const isStaff = role === 'admin' || role === 'moderator';

      navigate(isStaff ? '/admin' : from || '/home', { replace: true });
    } catch (err) {
      const data = err.response?.data;
      setError(
        (typeof data === 'string' ? data : data?.message) ||
          'Could not log you in. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col items-center justify-center bg-neutral-50/70 px-4 py-12 sm:px-6">
      <div className="w-full max-w-[440px]">
        {/* Top Brand Row */}
        <div className="mb-6 flex items-center justify-between">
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
            Browse ads <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {/* Main Card */}
        <main className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_40px_-24px_rgba(17,24,39,0.25)]">
          {/* Signature yellow + brand top bar */}
          <div className="flex h-1.5 w-full">
            <div className="w-1/3 bg-accent" />
            <div className="w-2/3 bg-brand" />
          </div>

          <div className="p-6 sm:p-8">
            <div className="border-l-4 border-accent pl-3.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">Welcome back</h1>
              <p className="mt-1 text-sm text-muted">Log in to manage your ads, chats, and saved items.</p>
            </div>

            {successMessage && !error && (
              <div
                role="status"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-3.5 py-3 text-sm text-green-900"
              >
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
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
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded p-1 text-muted transition hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 min-h-11 w-full cursor-pointer rounded-full bg-brand px-5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Logging in...' : 'Log in'}
              </button>
            </form>
          </div>

          <div className="border-t border-line bg-tint/60 px-6 py-4 text-center text-sm text-muted">
            New to OLX?{' '}
            <Link to="/signup" className="font-bold text-brand hover:underline">
              Create an account
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Login;
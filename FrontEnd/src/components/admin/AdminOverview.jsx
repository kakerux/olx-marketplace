import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../../config';
import { errorClass } from '../formStyles';

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const MiniBarChart = ({ title, data }) => {
  const max = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="mt-0.5 text-xs text-muted">Last 14 days</p>
      <div className="mt-4 flex h-36 items-end gap-1.5">
        {data.map((d) => {
          const pct = Math.max((d.count / max) * 100, d.count > 0 ? 8 : 2);
          return (
            <div key={d.date} className="group flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-semibold text-muted opacity-0 transition group-hover:opacity-100">
                {d.count}
              </span>
              <div
                title={`${d.date}: ${d.count}`}
                style={{ height: `${pct}%` }}
                className={`w-full rounded-t transition ${d.count > 0 ? 'bg-brand' : 'bg-tint'}`}
              />
              <span className="text-[10px] text-muted">{d.date.slice(8)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const StatCard = ({ label, value, sub, onClick }) => (
  <div
    onClick={onClick}
    className={`rounded-xl border border-line bg-white p-5 ${onClick ? 'cursor-pointer hover:border-brand' : ''}`}
  >
    <p className="text-xs font-bold tracking-wide text-muted uppercase">{label}</p>
    <p className="mt-2 text-3xl font-extrabold text-ink">{value}</p>
    {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
  </div>
);

const AdminOverview = ({ onDenied, onGoToAds }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    axios
      .get(`${API_URL}/admin/stats`, { headers: authHeaders() })
      .then((res) => !ignore && setStats(res.data))
      .catch((err) => {
        if (ignore) return;
        if (err.response?.status === 403) onDenied();
        else setError(err.response?.data?.message || 'Could not load dashboard stats.');
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [onDenied]);

  if (loading) return <p className="text-muted">Loading dashboard...</p>;
  if (error) return <p role="alert" className={errorClass}>{error}</p>;
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
        Moderation is currently{' '}
        <span className="font-bold">{stats.moderationRequired ? 'ON (new ads wait for approval)' : 'OFF (new ads go live immediately)'}</span>.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending ads"
          value={stats.ads.pending}
          sub="Click to review"
          onClick={onGoToAds}
        />
        <StatCard
          label="Active ads"
          value={stats.ads.active}
          sub={`${stats.ads.last7} posted in last 7 days · ${stats.ads.total} total`}
        />
        <StatCard
          label="Users"
          value={stats.users ? stats.users.total : '—'}
          sub={
            stats.users
              ? `${stats.users.last7} new (7d) · ${stats.users.suspended} suspended · ${stats.users.banned} banned`
              : 'User model unavailable'
          }
        />
        <StatCard label="Conversations" value={stats.chats.total} sub={`${stats.ads.sold} ads marked sold`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <MiniBarChart title="New Ads" data={stats.series?.ads || []} />
        {stats.series?.users?.length > 0 && <MiniBarChart title="New Users" data={stats.series.users} />}
      </div>
    </div>
  );
};

export default AdminOverview;
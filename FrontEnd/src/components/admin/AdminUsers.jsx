import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Search } from 'lucide-react';
import { API_URL } from '../../config';
import { errorClass } from '../formStyles';

const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

const AdminUsers = ({ onDenied }) => {
  const [q, setQ] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ users: [], total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  // inline status action (suspend / ban)
  const [actionUser, setActionUser] = useState(null); // { id, status }
  const [reason, setReason] = useState('');

  const loadUsers = useCallback(() => {
    setLoading(true);
    setError('');
    axios
      .get(`${API_URL}/admin/users`, {
        headers: authHeaders(),
        params: {
          q: q || undefined,
          status: statusFilter || undefined,
          role: roleFilter || undefined,
          page,
          limit: 20,
        },
      })
      .then((res) => setData(res.data))
      .catch((err) => {
        if (err.response?.status === 403) onDenied();
        else setError(err.response?.data?.message || 'Could not load users.');
      })
      .finally(() => setLoading(false));
  }, [q, statusFilter, roleFilter, page, onDenied]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setQ(searchInput.trim());
  };

  const changeRole = async (userId, role) => {
    setBusyId(userId);
    setError('');
    try {
      await axios.patch(`${API_URL}/admin/users/${userId}/role`, { role }, { headers: authHeaders() });
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not change role.');
    } finally {
      setBusyId(null);
    }
  };

  const changeStatus = async (userId, nextStatus, statusReason = '') => {
    setBusyId(userId);
    setError('');
    try {
      await axios.patch(
        `${API_URL}/admin/users/${userId}/status`,
        { status: nextStatus, reason: statusReason },
        { headers: authHeaders() }
      );
      setActionUser(null);
      setReason('');
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update user status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-full border border-line bg-white px-3.5 text-sm font-medium outline-none"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="banned">Banned</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-full border border-line bg-white px-3.5 text-sm font-medium outline-none"
          >
            <option value="">All roles</option>
            <option value="user">User</option>
            <option value="moderator">Moderator</option>
            <option value="admin">Admin</option>
          </select>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email..."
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
      {loading && <p className="text-muted">Loading users...</p>}

      {!loading && data.users.length === 0 && (
        <div className="rounded-xl border border-line bg-white p-8 text-center text-muted">
          No users match these filters.
        </div>
      )}

      {/* Users list */}
      <div className="space-y-3">
        {data.users.map((u) => (
          <div key={u._id} className="rounded-xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-ink">{u.name}</p>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                      u.accountStatus === 'active'
                        ? 'bg-green-100 text-green-800'
                        : u.accountStatus === 'suspended'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {u.accountStatus}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {u.email || 'No email'} · {u.ads} {u.ads === 1 ? 'ad' : 'ads'} · Joined{' '}
                  {new Date(u.joined).toLocaleDateString('en-IN')}
                </p>
                {u.reason && <p className="mt-1 text-xs text-red-700">Reason: {u.reason}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Role for ${u.name}`}
                  value={u.role}
                  disabled={busyId === u._id}
                  onChange={(e) => changeRole(u._id, e.target.value)}
                  className="min-h-9 rounded-lg border border-line bg-white px-2.5 text-xs font-bold capitalize outline-none"
                >
                  <option value="user">User</option>
                  <option value="moderator">Moderator</option>
                  <option value="admin">Admin</option>
                </select>

                {u.role !== 'admin' && (
                  <>
                    {u.accountStatus !== 'active' ? (
                      <button
                        type="button"
                        disabled={busyId === u._id}
                        onClick={() => changeStatus(u._id, 'active')}
                        className="min-h-9 cursor-pointer rounded-full bg-green-600 px-3.5 text-xs font-bold text-white hover:bg-green-700 disabled:opacity-50"
                      >
                        Reactivate
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={busyId === u._id}
                          onClick={() => {
                            setActionUser({ id: u._id, status: 'suspended' });
                            setReason('');
                          }}
                          className="min-h-9 cursor-pointer rounded-full border border-line bg-white px-3.5 text-xs font-bold text-ink hover:bg-tint disabled:opacity-50"
                        >
                          Suspend
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u._id}
                          onClick={() => {
                            setActionUser({ id: u._id, status: 'banned' });
                            setReason('');
                          }}
                          className="min-h-9 cursor-pointer rounded-full border border-red-200 bg-white px-3.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          Ban
                        </button>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>

            {actionUser?.id === u._id && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={`Reason to ${actionUser.status === 'banned' ? 'ban' : 'suspend'} this user (required)`}
                  maxLength={300}
                  className="min-h-9 flex-1 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
                />
                <button
                  type="button"
                  disabled={!reason.trim() || busyId === u._id}
                  onClick={() => changeStatus(u._id, actionUser.status, reason.trim())}
                  className="min-h-9 cursor-pointer rounded-lg bg-red-600 px-4 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  Confirm {actionUser.status === 'banned' ? 'Ban' : 'Suspend'}
                </button>
                <button
                  type="button"
                  onClick={() => setActionUser(null)}
                  className="min-h-9 cursor-pointer rounded-lg border border-line px-3 text-xs font-bold text-ink"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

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

export default AdminUsers;
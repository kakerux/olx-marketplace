import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, ChevronDown, LogOut, ShieldAlert, ShoppingBag, User, Users } from 'lucide-react';
import useDismiss from '../utils/useDismiss';
import AdminOverview from '../components/admin/AdminOverview';
import AdminAds from '../components/admin/AdminAds';
import AdminUsers from '../components/admin/AdminUsers';

function getTokenInfo() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return { role: '', name: 'Admin' };
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return {
      role: String(payload.Role ?? payload.role ?? '').trim().toLowerCase(),
      name: payload.name ?? payload.Name ?? payload.email ?? 'Admin',
    };
  } catch {
    return { role: '', name: 'Admin' };
  }
}

const Admin = () => {
  const navigate = useNavigate();
  const { role, name } = getTokenInfo();
  const isAdmin = role === 'admin';

  const [tab, setTab] = useState('overview');
  const [denied, setDenied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismiss(menuRef, menuOpen, closeMenu);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'ads', label: 'Ads', icon: ShoppingBag },
    ...(isAdmin ? [{ id: 'users', label: 'Users', icon: Users }] : []),
  ];

  const activeTitle = tabs.find((t) => t.id === tab)?.label || 'Admin Panel';

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface text-ink">
      {denied ? (
        <main className="mx-auto max-w-[1200px] px-6 py-12">
          <div className="rounded-2xl border border-line bg-white p-10 text-center">
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-tint text-brand">
              <ShieldAlert size={26} aria-hidden="true" />
            </div>
            <p className="mt-4 text-lg font-bold">Access denied</p>
            <p className="mt-1 text-muted">You need an admin or moderator account to view this page.</p>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-5 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-dark"
            >
              Log out
            </button>
          </div>
        </main>
      ) : (
        <div className="mx-auto flex max-w-[1600px] flex-col md:flex-row">
          {/* Left Sidebar */}
          <aside className="w-full shrink-0 border-b border-line bg-white md:min-h-screen md:w-64 md:border-r md:border-b-0">
            <div className="sticky top-0 p-5">
              <div className="mb-6">
                <h1 className="text-xl font-extrabold text-ink">Admin Panel</h1>
                <p className="mt-0.5 text-xs text-muted">
                  Role: <span className="font-semibold capitalize text-ink">{role || 'staff'}</span>
                </p>
              </div>

              <nav className="flex gap-1.5 overflow-x-auto md:flex-col" aria-label="Admin sections">
                {tabs.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      className={`flex min-h-11 shrink-0 cursor-pointer items-center gap-3 rounded-xl px-4 text-sm font-bold transition md:w-full ${
                        active ? 'bg-brand text-white' : 'text-ink hover:bg-tint'
                      }`}
                    >
                      <Icon size={18} aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Right Workspace */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Top Bar with User Icon on Top Right */}
            <header className="flex items-center justify-between border-b border-line bg-white px-6 py-3.5">
              <h2 className="text-xl font-bold text-ink">{activeTitle}</h2>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 text-sm font-semibold text-ink transition hover:bg-tint"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-tint text-ink">
                    <User size={16} aria-hidden="true" />
                  </span>
                  <span className="hidden capitalize sm:inline">{role || 'Admin'}</span>
                  <ChevronDown size={15} aria-hidden="true" className="text-muted" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-xl border border-line bg-white shadow-lg"
                  >
                    <div className="border-b border-line px-4 py-2.5">
                      <p className="truncate text-sm font-bold text-ink">{name}</p>
                      <p className="text-xs capitalize text-muted">{role || 'Administrator'}</p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut size={16} aria-hidden="true" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 px-6 pt-6 pb-12">
              {tab === 'overview' && (
                <AdminOverview onDenied={() => setDenied(true)} onGoToAds={() => setTab('ads')} />
              )}
              {tab === 'ads' && <AdminAds onDenied={() => setDenied(true)} />}
              {tab === 'users' && isAdmin && <AdminUsers onDenied={() => setDenied(true)} />}
            </main>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
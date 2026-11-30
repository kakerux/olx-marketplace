import { Navigate, Outlet, useLocation } from 'react-router-dom';

function readToken() {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp * 1000 < Date.now()) throw new Error('expired');
    return payload;
  } catch {
    localStorage.removeItem('token');
    return null;
  }
}

const ProtectedRoute = ({ role, guestOnly = false, userOnly = false, requireAuth = true }) => {
  const location = useLocation();
  const payload = readToken();
  const myRole = String(payload?.Role ?? payload?.role ?? '').trim().toLowerCase();
  const isStaff = myRole === 'admin' || myRole === 'moderator';

  // Login and signup pages
  if (guestOnly) {
    if (!payload) return <Outlet />;
    return <Navigate to={isStaff ? '/admin' : '/home'} replace />;
  }

  // Block admins/moderators from accessing user-facing pages (/home, /search, etc.)
  if (userOnly && isStaff) {
    return <Navigate to="/admin" replace />;
  }

  // Public user pages (guests allowed, admins blocked above)
  if (!requireAuth) {
    return <Outlet />;
  }

  // Private pages requiring login
  if (!payload) {
    return (
      <Navigate to="/login" replace state={{ from: location, message: 'Please log in to continue.' }} />
    );
  }

  // Admin-only routes (normal users sent back to /home)
  if (role === 'admin' && !isStaff) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
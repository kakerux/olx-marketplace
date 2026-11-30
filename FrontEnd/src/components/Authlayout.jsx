// src/components/AuthLayout.jsx
// Shared frame for the Login and Signup pages (brand panel on the left, form card on the right).

import './auth.css';

const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="auth-page">
    <aside className="auth-aside">
      <div className="auth-brand">OLX</div>
      <div>
        <p className="auth-aside-title">
          Sell what you don&apos;t use. Find what you need nearby.
        </p>
        <ul className="auth-points">
          <li>Post an ad with photos in a few minutes</li>
          <li>Chat with buyers and sellers inside the app</li>
          <li>Meet nearby and complete the deal offline</li>
        </ul>
      </div>
    </aside>

    <main className="auth-main">
      <div className="auth-card">
        <h1>{title}</h1>
        <p className="auth-sub">{subtitle}</p>
        {children}
        <p className="auth-footer">{footer}</p>
      </div>
    </main>
  </div>
);

export default AuthLayout;
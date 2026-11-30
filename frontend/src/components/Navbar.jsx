import React from 'react';
import { ShieldCheck, User, LogOut, Package, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({
  lang,
  setLang,
  t,
  onOpenAuth,
  onOpenMyOrders,
  onOpenAdmin
}) {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <a href="#top" className="brand-lockup" aria-label="Elegant Furniture Home">
          <div className="brand-logo-wrap">
            <img src="/images/logo.jpg" alt="Elegant Furniture Logo" />
          </div>
          <div>
            <div className="brand-title">Elegant Furniture</div>
            <div className="brand-domain">elegantfurniture.am</div>
          </div>
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          <a href="#order-studio">{t.nav.studio}</a>
          <a href="#standards">{t.nav.standards}</a>
          <a href="#track-order">{t.nav.track}</a>
        </nav>

        <div className="nav-actions">
          <div className="lang-switch" role="group" aria-label="Language switcher">
            {['hy', 'en', 'ru'].map((code) => (
              <button
                key={code}
                type="button"
                className={`lang-btn ${lang === code ? 'active' : ''}`}
                onClick={() => setLang(code)}
              >
                {code === 'hy' ? 'ՀԱՅ' : code.toUpperCase()}
              </button>
            ))}
          </div>

          {user ? (
            <>
              <button type="button" className="btn btn-outline btn-sm" onClick={onOpenMyOrders}>
                <Package size={15} />
                {t.nav.myOrders}
              </button>
              {user.role === 'admin' && (
                <button type="button" className="btn btn-gold btn-sm" onClick={onOpenAdmin}>
                  <ShieldCheck size={15} />
                  {t.nav.admin}
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={logout}
                title={t.nav.logout}
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-outline btn-sm" onClick={onOpenAuth}>
              <User size={15} />
              {t.nav.login}
            </button>
          )}

          <a href="#order-studio" className="btn btn-gold btn-sm">
            <Lock size={14} />
            {t.nav.orderNow}
          </a>
        </div>
      </div>
    </header>
  );
}

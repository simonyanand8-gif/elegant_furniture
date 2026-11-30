import React, { useEffect, useState } from 'react';
import { ShieldCheck, User, LogOut, Package, Lock, Menu, X } from 'lucide-react';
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
  const [menuOpen, setMenuOpen] = useState(false);

  // Prevent background scroll when mobile menu drawer is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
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
          <div className="lang-switch desktop-only-flex" role="group" aria-label="Language switcher">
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
              <button
                type="button"
                className="btn btn-outline btn-sm desktop-only-flex"
                onClick={onOpenMyOrders}
              >
                <Package size={15} />
                {t.nav.myOrders}
              </button>
              {user.role === 'admin' && (
                <button
                  type="button"
                  className="btn btn-gold btn-sm desktop-only-flex"
                  onClick={onOpenAdmin}
                >
                  <ShieldCheck size={15} />
                  {t.nav.admin}
                </button>
              )}
              <button
                type="button"
                className="btn btn-outline btn-sm desktop-only-flex"
                onClick={logout}
                title={t.nav.logout}
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline btn-sm desktop-only-flex"
              onClick={onOpenAuth}
            >
              <User size={15} />
              {t.nav.login}
            </button>
          )}

          <a href="#order-studio" className="btn btn-gold btn-sm nav-order-cta">
            <Lock size={14} />
            <span>{t.nav.orderNow}</span>
          </a>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>

      {/* Mobile Full-Width Navigation Drawer (rendered outside sticky blurred header so position:fixed spans full viewport) */}
      {menuOpen && (
        <div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="Mobile menu">
          <div className="container mobile-drawer-inner">
            <div className="mobile-drawer-lang">
              <div className="lang-switch" role="group" aria-label="Mobile language switcher">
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
            </div>

            <nav className="mobile-drawer-links">
              <a href="#order-studio" onClick={closeMenu}>
                {t.nav.studio}
              </a>
              <a href="#standards" onClick={closeMenu}>
                {t.nav.standards}
              </a>
              <a href="#track-order" onClick={closeMenu}>
                {t.nav.track}
              </a>
              <a href="#faq" onClick={closeMenu}>
                FAQ
              </a>
            </nav>

            <div className="mobile-drawer-actions">
              {user ? (
                <>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      closeMenu();
                      onOpenMyOrders();
                    }}
                  >
                    <Package size={16} />
                    {t.nav.myOrders}
                  </button>
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      className="btn btn-gold"
                      onClick={() => {
                        closeMenu();
                        onOpenAdmin();
                      }}
                    >
                      <ShieldCheck size={16} />
                      {t.nav.admin}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      closeMenu();
                      logout();
                    }}
                  >
                    <LogOut size={16} />
                    {t.nav.logout}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    closeMenu();
                    onOpenAuth();
                  }}
                >
                  <User size={16} />
                  {t.nav.login}
                </button>
              )}

              <a href="#order-studio" className="btn btn-gold" onClick={closeMenu}>
                <Lock size={15} />
                {t.nav.orderNow}
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import React, { useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext.jsx';
import { apiRequest } from './api/client.js';
import { translations } from './i18n/translations.js';
import Navbar from './components/Navbar.jsx';
import Hero from './components/Hero.jsx';
import FurnitureConfigurator from './components/FurnitureConfigurator.jsx';
import QualityShowcase from './components/QualityShowcase.jsx';
import OrderTracking from './components/OrderTracking.jsx';
import OrderModal from './components/OrderModal.jsx';
import SwatchRequestModal from './components/SwatchRequestModal.jsx';
import AuthModal from './components/AuthModal.jsx';
import AccountOrdersModal from './components/AccountOrdersModal.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import SeoFaqSection from './components/SeoFaqSection.jsx';
import Footer from './components/Footer.jsx';
import Preloader from './components/Preloader.jsx';

const SUPPORTED_LANGS = new Set(['hy', 'en', 'ru']);
const LANG_STORAGE_KEY = 'ef_lang';

function getInitialLang() {
  try {
    const queryLang = new URLSearchParams(window.location.search).get('lang');
    if (queryLang && SUPPORTED_LANGS.has(queryLang)) {
      window.localStorage.setItem(LANG_STORAGE_KEY, queryLang);
      return queryLang;
    }
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.has(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors in private browsing
  }
  return 'hy';
}

function getInitialSlugFromPath() {
  const match = window.location.pathname.match(/^\/furniture\/([a-z0-9-]+)\/?$/i);
  return match ? match[1].toLowerCase() : '';
}

function AppShell() {
  const [lang, setLangState] = useState(getInitialLang);
  const [products, setProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [usdRate, setUsdRate] = useState(390);
  const [catalogError, setCatalogError] = useState('');

  const [orderSelection, setOrderSelection] = useState(null);
  const [swatchContext, setSwatchContext] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [showMyOrders, setShowMyOrders] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const t = translations[lang] || translations.hy;

  const setLang = (nextLang) => {
    if (!SUPPORTED_LANGS.has(nextLang)) return;
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    if (t.pageTitle) {
      document.title = t.pageTitle;
    }
    if (t.metaDescription) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute('content', t.metaDescription);
    }
  }, [lang, t.pageTitle, t.metaDescription]);

  const loadCatalog = () => {
    setCatalogLoading(true);
    setCatalogError('');
    apiRequest('/api/catalog/products')
      .then((data) => {
        setProducts(data.products || []);
        if (data.usdRateApprox) setUsdRate(data.usdRateApprox);
      })
      .catch((err) => setCatalogError(err.message))
      .finally(() => setCatalogLoading(false));
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  return (
    <>
      <Preloader catalogReady={!catalogLoading} lang={lang} />

      <Navbar
        lang={lang}
        setLang={setLang}
        t={t}
        onOpenAuth={() => setShowAuth(true)}
        onOpenMyOrders={() => setShowMyOrders(true)}
        onOpenAdmin={() => setShowAdmin(true)}
      />

      <main>
        <Hero t={t} />

        {catalogError ? (
          <section id="order-studio" className="studio-section">
            <div className="container">
              <div
                className="alert-error"
                style={{
                  color: '#8a1c1c',
                  background: '#fdecec',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12
                }}
              >
                <span>{catalogError}</span>
                <button type="button" className="btn btn-dark btn-sm" onClick={loadCatalog}>
                  {t.studio.retryBtn}
                </button>
              </div>
            </div>
          </section>
        ) : (
          <FurnitureConfigurator
            products={products}
            loading={catalogLoading}
            initialSlug={getInitialSlugFromPath()}
            usdRate={usdRate}
            lang={lang}
            t={t}
            onStartOrder={(sel) => setOrderSelection(sel)}
            onStartSwatches={(ctx) => setSwatchContext(ctx)}
          />
        )}

        <QualityShowcase t={t} />
        <OrderTracking t={t} />
        <SeoFaqSection t={t} />
      </main>

      <Footer t={t} />

      {orderSelection && (
        <OrderModal
          selection={orderSelection}
          lang={lang}
          t={t}
          onClose={() => setOrderSelection(null)}
        />
      )}

      {swatchContext && (
        <SwatchRequestModal
          swatchContext={swatchContext}
          lang={lang}
          t={t}
          onClose={() => setSwatchContext(null)}
        />
      )}

      {showAuth && <AuthModal t={t} onClose={() => setShowAuth(false)} />}
      {showMyOrders && <AccountOrdersModal t={t} onClose={() => setShowMyOrders(false)} />}
      {showAdmin && <AdminDashboard t={t} onClose={() => setShowAdmin(false)} />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

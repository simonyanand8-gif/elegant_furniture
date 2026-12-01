import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  ZoomIn,
  ZoomOut,
  SwatchBook
} from 'lucide-react';
import { formatAmd } from '../i18n/translations.js';

const CATEGORY_ORDER = ['all', 'living', 'kitchen', 'bedroom'];

export default function FurnitureConfigurator({
  products,
  loading = false,
  initialSlug = '',
  usdRate,
  lang,
  t,
  onStartOrder,
  onStartSwatches
}) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [colorCode, setColorCode] = useState('');
  const [qualityCode, setQualityCode] = useState('');
  const [sizeCode, setSizeCode] = useState('');
  const [finishCode, setFinishCode] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);
  const [eveningMode, setEveningMode] = useState(false);
  const [loadedImages, setLoadedImages] = useState({});

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length, living: 0, kitchen: 0, bedroom: 0 };
    for (const p of products) {
      if (counts[p.category] !== undefined) counts[p.category] += 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'all') return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  const activeProduct = useMemo(() => {
    return (
      filteredProducts.find((p) => p.slug === selectedSlug) ||
      filteredProducts[0] ||
      products[0] ||
      null
    );
  }, [filteredProducts, selectedSlug, products]);

  useEffect(() => {
    if (!activeProduct) return;
    setSelectedSlug(activeProduct.slug);
    const { colors, qualities, sizes, finishes } = activeProduct.options;
    setColorCode(colors[0]?.code || '');
    setQualityCode(qualities[1]?.code || qualities[0]?.code || '');
    setSizeCode(sizes[1]?.code || sizes[0]?.code || '');
    setFinishCode(finishes[0]?.code || '');
    setQuantity(1);
    setZoomed(false);
  }, [activeProduct?.slug]);

  if (loading || !activeProduct) {
    return (
      <section id="order-studio" className="studio-section" aria-busy="true" aria-live="polite">
        <div className="container">
          <div className="section-header dark-text">
            <div className="eyebrow">
              <Palette size={14} />
              {t.studio.eyebrow}
            </div>
            <h2>{t.studio.title}</h2>
            <p>{t.studio.subtitle}</p>
          </div>

          {/* Reserved Skeleton Category Tabs */}
          <div className="category-tabs">
            {[155, 130, 175, 125].map((w, i) => (
              <div key={i} className="skeleton skeleton-pill" style={{ width: w, height: 42 }} />
            ))}
          </div>

          {/* Reserved Skeleton Product Strip */}
          <div className="product-strip">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="product-pill-card skeleton-card-shell">
                <div className="skeleton" style={{ width: 64, height: 50, borderRadius: 8, flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'grid', gap: 8 }}>
                  <div className="skeleton" style={{ height: 13, width: '85%', borderRadius: 6 }} />
                  <div className="skeleton" style={{ height: 11, width: '55%', borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>

          {/* Reserved Full-Size Skeleton Configurator Grid */}
          <div className="configurator-grid">
            <div className="stage-card">
              <div className="stage-viewport skeleton-stage-viewport">
                <div className="skeleton-stage-overlay">
                  <div className="luxury-spinner" />
                  <span>{t.studio.loadingCatalog}</span>
                </div>
              </div>

              <div className="stage-color-strip">
                <div style={{ display: 'grid', gap: 6, width: 170 }}>
                  <div className="skeleton" style={{ height: 13, width: '100%', borderRadius: 6 }} />
                  <div className="skeleton" style={{ height: 11, width: '65%', borderRadius: 6 }} />
                </div>
                <div className="stage-color-buttons">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="skeleton skeleton-pill" style={{ width: 132, height: 42 }} />
                  ))}
                </div>
              </div>

              <div className="spec-grid">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="spec-box">
                    <div className="skeleton" style={{ height: 10, width: '48%', borderRadius: 5, marginBottom: 8 }} />
                    <div className="skeleton" style={{ height: 14, width: '88%', borderRadius: 6 }} />
                  </div>
                ))}
              </div>
            </div>

            <div className="controls-panel">
              <div className="skeleton" style={{ height: 32, width: '72%', borderRadius: 8, marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 14, width: '90%', borderRadius: 6, marginBottom: 18 }} />
              <div className="skeleton" style={{ height: 54, width: '100%', borderRadius: 10, marginBottom: 24 }} />

              <div style={{ display: 'grid', gap: 10, marginBottom: 22 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 86, width: '100%', borderRadius: 14 }} />
                ))}
              </div>

              <div className="option-grid" style={{ marginBottom: 22 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="skeleton" style={{ height: 56, borderRadius: 8 }} />
                ))}
              </div>

              <div className="skeleton-dark" style={{ height: 158, width: '100%', borderRadius: 14 }} />
            </div>
          </div>
        </div>
      </section>
    );
  }

  const { colors, qualities, sizes, finishes } = activeProduct.options;
  const activeColor = colors.find((c) => c.code === colorCode) || colors[0];
  const activeQuality = qualities.find((q) => q.code === qualityCode) || qualities[0];
  const activeSize = sizes.find((s) => s.code === sizeCode) || sizes[0];
  const activeFinish = finishes.find((f) => f.code === finishCode) || finishes[0];

  const unitPriceAmd = Math.max(
    10000,
    activeProduct.basePriceAmd +
      (activeColor?.priceDelta || 0) +
      (activeQuality?.priceDelta || 0) +
      (activeSize?.priceDelta || 0) +
      (activeFinish?.priceDelta || 0)
  );
  const totalPriceAmd = unitPriceAmd * quantity;
  const approxUsd = Math.round(totalPriceAmd / (usdRate || 390));
  const estimatedDays = activeProduct.leadDays + (activeQuality?.extraDays || 0);
  const warrantyYears = activeQuality?.warrantyYears || 3;

  const getLocalized = (obj, fallback = '') => {
    if (!obj) return fallback;
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.hy || obj.en || fallback;
  };

  const getFieldLocalized = (item, baseKey) => {
    if (!item) return '';
    return item[`${baseKey}_${lang}`] || item[`${baseKey}_hy`] || item[`${baseKey}_en`] || '';
  };

  const formatDelta = (delta) => {
    if (!delta) return t.studio.included;
    return `${delta > 0 ? '+' : ''}${formatAmd(delta)}`;
  };

  const handleOrderClick = () => {
    onStartOrder({
      product: activeProduct,
      color: activeColor,
      quality: activeQuality,
      size: activeSize,
      finish: activeFinish,
      quantity,
      unitPriceAmd,
      totalPriceAmd,
      estimatedDays,
      warrantyYears
    });
  };

  const handleSwatchClick = () => {
    onStartSwatches({
      product: activeProduct,
      initialColorCode: activeColor.code,
      quality: activeQuality
    });
  };

  return (
    <section id="order-studio" className="studio-section ef-reveal">
      <div className="container">
        <div className="section-header dark-text">
          <div className="eyebrow">
            <Palette size={14} />
            {t.studio.eyebrow}
          </div>
          <h2>{t.studio.title}</h2>
          <p>{t.studio.subtitle}</p>
        </div>

        {/* Room / Collection Tabs with Live Model Counts */}
        <div className="category-tabs" role="tablist" aria-label="Furniture room collections">
          {CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`cat-tab ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {t.studio.categories[cat]}{' '}
              <span style={{ opacity: 0.72, fontWeight: 500 }}>({categoryCounts[cat] || 0})</span>
            </button>
          ))}
        </div>

        {/* Furniture Model Selector Strip */}
        <div className="product-strip">
          {filteredProducts.map((item) => {
            const firstColor = item.options.colors[0];
            const isSelected = item.slug === activeProduct.slug;
            return (
              <button
                key={item.slug}
                type="button"
                className={`product-pill-card ${isSelected ? 'active' : ''}`}
                onClick={() => setSelectedSlug(item.slug)}
              >
                <div className="product-pill-thumb">
                  <img
                    src={firstColor.image}
                    alt={getLocalized(item.name)}
                    loading="lazy"
                    decoding="async"
                    width={64}
                    height={50}
                  />
                </div>
                <div className="product-pill-info">
                  <strong>{getLocalized(item.name)}</strong>
                  <span>{formatAmd(item.basePriceAmd)}+</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Interactive Visual Configurator */}
        <div className="configurator-grid">
          {/* LEFT: Photorealistic Live Color Preview Stage */}
          <div className="stage-card">
            <div
              className={`stage-viewport ${zoomed ? 'zoomed' : ''} ${eveningMode ? 'ambient-evening' : ''}`}
              onClick={() => setZoomed((z) => !z)}
            >
              {!loadedImages[activeColor.image] && (
                <div className="skeleton-stage-overlay subtle">
                  <div className="luxury-spinner" />
                </div>
              )}

              {colors.map((c) => (
                <img
                  key={c.code}
                  src={c.image}
                  alt={`${getLocalized(activeProduct.name)} — ${getFieldLocalized(c, 'label')}`}
                  onLoad={() =>
                    setLoadedImages((prev) => (prev[c.image] ? prev : { ...prev, [c.image]: true }))
                  }
                  className={`stage-img ${c.code === activeColor.code ? 'visible' : ''}`}
                />
              ))}

              <div className="stage-badges-top">
                <div className="stage-chip">
                  <span className="stage-dot" style={{ background: activeColor.hex }} />
                  <span>{getFieldLocalized(activeColor, 'label')}</span>
                </div>
                <div className="stage-chip">
                  <Sparkles size={13} />
                  <span>{activeQuality.tier}</span>
                </div>
              </div>

              <div className="stage-toolbar" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className={`stage-tool-btn ${eveningMode ? 'active' : ''}`}
                  onClick={() => setEveningMode((m) => !m)}
                >
                  {eveningMode ? <Sun size={14} /> : <Moon size={14} />}
                  {eveningMode ? t.studio.studioLight : t.studio.eveningLight}
                </button>
                <button
                  type="button"
                  className={`stage-tool-btn ${zoomed ? 'active' : ''}`}
                  onClick={() => setZoomed((z) => !z)}
                >
                  {zoomed ? <ZoomOut size={14} /> : <ZoomIn size={14} />}
                  {zoomed ? t.studio.zoomOut : t.studio.zoomIn}
                </button>
              </div>
            </div>

            {/* Primary Color Switcher Buttons directly below photo */}
            <div className="stage-color-strip">
              <div>
                <div className="control-label" style={{ marginBottom: 4 }}>
                  {t.studio.colorLabel}
                </div>
                <div style={{ fontSize: '0.82rem', color: '#5f5b55' }}>
                  {getFieldLocalized(activeColor, 'label')}
                </div>
              </div>

              <div className="stage-color-buttons" role="group" aria-label="Furniture color selector">
                {colors.map((c) => {
                  const isActive = c.code === activeColor.code;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      className={`color-swatch-btn ${isActive ? 'active' : ''}`}
                      onClick={() => setColorCode(c.code)}
                      aria-pressed={isActive}
                    >
                      <span
                        className="swatch-circle"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, ${c.hex}, ${c.swatchAccent || c.hex})`
                        }}
                      />
                      <span>{getFieldLocalized(c, 'label')}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Technical Craft Specifications */}
            <div className="spec-grid">
              <div className="spec-box">
                <small>{t.studio.specFrame}</small>
                <strong>{getLocalized(activeProduct.frame)}</strong>
              </div>
              <div className="spec-box">
                <small>{t.studio.specAbrasion}</small>
                <strong>{activeQuality.martindale}</strong>
              </div>
              <div className="spec-box">
                <small>{t.studio.specCore}</small>
                <strong>{getFieldLocalized(activeQuality, 'foam')}</strong>
              </div>
              <div className="spec-box">
                <small>{t.studio.specDimensions}</small>
                <strong>{activeProduct.dimensionsSummary}</strong>
              </div>
            </div>

            <div className="cert-row">
              {activeProduct.certifications.map((cert) => (
                <span key={cert} className="cert-tag">
                  <CheckCircle2 size={13} />
                  {cert}
                </span>
              ))}
            </div>
          </div>

          {/* RIGHT: Quality Grade, Size, Hardware & Live Order Box */}
          <div className="controls-panel">
            <h3 className="controls-title">{getLocalized(activeProduct.name)}</h3>
            <p className="controls-subtitle">{getLocalized(activeProduct.subtitle)}</p>
            <p className="controls-desc">{getLocalized(activeProduct.description)}</p>

            {/* Step 2: Quality & Material Grade */}
            <div className="control-group">
              <div className="control-label">
                {t.studio.qualityLabel}
                <span>
                  <Layers size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {activeQuality.warrantyYears} {t.studio.years}
                </span>
              </div>

              <div className="quality-list">
                {qualities.map((q) => {
                  const isActive = q.code === activeQuality.code;
                  return (
                    <button
                      key={q.code}
                      type="button"
                      className={`quality-card ${isActive ? 'active' : ''}`}
                      onClick={() => setQualityCode(q.code)}
                      aria-pressed={isActive}
                    >
                      <div className="quality-card-top">
                        <span className="quality-tier-badge">{q.tier}</span>
                        <span className="quality-price-delta">{formatDelta(q.priceDelta)}</span>
                      </div>
                      <div className="quality-name">{getFieldLocalized(q, 'label')}</div>
                      <div className="quality-meta">
                        <span>{getFieldLocalized(q, 'composition')}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Dimensions / Configuration */}
            <div className="control-group">
              <div className="control-label">
                {t.studio.sizeLabel}
                <span>{getFieldLocalized(activeSize, 'label')}</span>
              </div>
              <div className="option-grid">
                {sizes.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    className={`option-chip ${s.code === activeSize.code ? 'active' : ''}`}
                    onClick={() => setSizeCode(s.code)}
                  >
                    <strong>{getFieldLocalized(s, 'label')}</strong>
                    <small>{formatDelta(s.priceDelta)}</small>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 4: Legs & Hardware Finish */}
            <div className="control-group">
              <div className="control-label">
                {t.studio.finishLabel}
                <span>{getFieldLocalized(activeFinish, 'label')}</span>
              </div>
              <div className="finish-row">
                {finishes.map((f) => (
                  <button
                    key={f.code}
                    type="button"
                    className={`finish-btn ${f.code === activeFinish.code ? 'active' : ''}`}
                    onClick={() => setFinishCode(f.code)}
                  >
                    <span className="finish-dot" style={{ background: f.hex }} />
                    <span>{getFieldLocalized(f, 'label')}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price & Secured Order Summary */}
            <div className="price-summary-box">
              <div className="price-row-top">
                <div>
                  <div style={{ fontSize: '0.78rem', color: '#b3aa9c', marginBottom: 4 }}>
                    {t.studio.totalPrice}
                  </div>
                  <div className="price-main">{formatAmd(totalPriceAmd)}</div>
                  <div className="price-usd">≈ ${approxUsd.toLocaleString('en-US')} USD</div>
                </div>

                <div className="qty-control" aria-label="Quantity selector">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="summary-meta-row">
                <span>
                  <Clock size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  {t.studio.leadTime} <strong>{estimatedDays} {t.studio.days}</strong>
                </span>
                <span>
                  <ShieldCheck size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  {t.studio.warranty} <strong>{warrantyYears} {t.studio.years}</strong>
                </span>
              </div>

              <div className="summary-cta-stack">
                <button type="button" className="btn btn-gold btn-lg" onClick={handleOrderClick}>
                  <ShieldCheck size={18} />
                  {t.studio.placeOrder}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleSwatchClick}
                  title={t.studio.freeSwatches}
                >
                  <SwatchBook size={17} />
                  {t.studio.freeSwatches}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

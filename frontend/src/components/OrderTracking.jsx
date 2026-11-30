import React, { useState } from 'react';
import { Search, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatAmd } from '../i18n/translations.js';

export default function OrderTracking({ t }) {
  const [orderNumber, setOrderNumber] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    try {
      const data = await apiRequest('/api/orders/track', {
        method: 'POST',
        body: {
          orderNumber: orderNumber.trim().toUpperCase(),
          phoneLast4: phoneLast4.trim()
        }
      });
      setResult(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="track-order" className="tracking-section">
      <div className="container">
        <div className="tracking-card">
          <div className="eyebrow" style={{ marginBottom: 12 }}>
            <ShieldCheck size={14} />
            {t.track.eyebrow}
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', margin: '0 0 8px' }}>
            {t.track.title}
          </h2>
          <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.92rem' }}>
            {t.track.subtitle}
          </p>

          <form className="tracking-form" onSubmit={handleSubmit}>
            <input
              type="text"
              className="input"
              placeholder={t.track.orderCodePlaceholder}
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              required
            />
            <input
              type="text"
              className="input"
              placeholder={t.track.phoneLast4Placeholder}
              maxLength={4}
              value={phoneLast4}
              onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              required
            />
            <button type="submit" className="btn btn-gold" disabled={loading}>
              <Search size={16} />
              {loading ? '...' : t.track.searchBtn}
            </button>
          </form>

          {error && (
            <div className="alert-error" style={{ marginTop: 16 }}>
              {error}
            </div>
          )}

          {result && (
            <div
              style={{
                marginTop: 22,
                padding: 18,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-gold)',
                background: '#0e0e12',
                display: 'grid',
                gridTemplateColumns: '120px 1fr',
                gap: 18,
                alignItems: 'center'
              }}
            >
              <img
                src={result.preview_image}
                alt={result.product_name_hy}
                style={{ width: 120, height: 92, objectFit: 'cover', borderRadius: 10 }}
              />
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <strong style={{ color: 'var(--gold-light)', fontSize: '1.05rem' }}>
                    {result.order_number}
                  </strong>
                  <span className={`status-badge status-${result.status}`}>
                    <CheckCircle2 size={12} style={{ marginRight: 4 }} />
                    {t.statuses[result.status] || result.status}
                  </span>
                </div>
                <div style={{ fontWeight: 600 }}>{result.product_name_hy}</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: result.color_hex,
                      marginRight: 6
                    }}
                  />
                  {result.color_label_hy} · {result.quality_label_hy} · {result.size_label_hy}
                </div>
                <div style={{ fontSize: '0.86rem', marginTop: 6 }}>
                  <strong>{formatAmd(result.total_price_amd)}</strong> · {result.delivery_city} ·{' '}
                  {result.estimated_days} {t.studio.days}
                </div>
                {result.admin_note && (
                  <div style={{ fontSize: '0.82rem', color: '#a9f0cb', marginTop: 6 }}>
                    {t.track.notePrefix} {result.admin_note}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

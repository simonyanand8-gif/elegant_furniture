import React, { useEffect, useState } from 'react';
import { X, Package } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatAmd } from '../i18n/translations.js';

export default function AccountOrdersModal({ t, onClose }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/orders/mine')
      .then((data) => setOrders(data.orders || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="modal-backdrop">
      <div className="modal-panel wide">
        <div className="modal-header">
          <h3>
            <Package size={20} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            {t.accountModal.title}
          </h3>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {loading ? (
          <div style={{ display: 'grid', gap: 14 }}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton-dark" style={{ height: 108, borderRadius: 14 }} />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>{t.accountModal.empty}</p>
        ) : (
          <div style={{ display: 'grid', gap: 14 }}>
            {orders.map((o) => (
              <div key={o.order_number} className="order-history-card">
                <img
                  src={o.preview_image}
                  alt={o.product_name_hy}
                  className="order-preview-img"
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <strong style={{ color: 'var(--gold-light)' }}>{o.order_number}</strong>
                    <span className={`status-badge status-${o.status}`}>
                      {t.statuses[o.status] || o.status}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600 }}>{o.product_name_hy}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {o.color_label_hy} · {o.quality_label_hy} · {o.size_label_hy} · ×{o.quantity}
                  </div>
                  {o.admin_note && (
                    <div style={{ fontSize: '0.8rem', color: '#9ce6be', marginTop: 4 }}>
                      {t.track.notePrefix} {o.admin_note}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: '#fff' }}>
                    {formatAmd(o.total_price_amd)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {o.created_at?.slice(0, 10)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

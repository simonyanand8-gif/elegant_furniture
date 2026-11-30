import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, Package, SwatchBook, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatAmd } from '../i18n/translations.js';

const ORDER_STATUSES = [
  'pending_review',
  'confirmed',
  'in_production',
  'quality_check',
  'delivered',
  'cancelled'
];

export default function AdminDashboard({ t, onClose }) {
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [swatches, setSwatches] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingOrder, setSavingOrder] = useState('');

  const adm = t.adminModal;

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, ord, sw, lg] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/orders'),
        apiRequest('/api/admin/swatches'),
        apiRequest('/api/admin/audit-logs')
      ]);
      setStats(ov.stats);
      setOrders(ord.orders || []);
      setSwatches(sw.swatches || []);
      setLogs(lg.logs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleStatusChange = async (orderNumber, newStatus) => {
    setSavingOrder(orderNumber);
    try {
      const data = await apiRequest(`/api/admin/orders/${orderNumber}/status`, {
        method: 'PATCH',
        body: { status: newStatus }
      });
      setOrders((prev) => prev.map((o) => (o.order_number === orderNumber ? data.order : o)));
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingOrder('');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-panel wide">
        <div className="modal-header">
          <h3>{adm.title}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
              <RefreshCw size={14} />
            </button>
            <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        {stats && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
              marginBottom: 20
            }}
          >
            <div className="standard-card" style={{ padding: 16 }}>
              <small style={{ color: 'var(--text-muted)' }}>{adm.totalOrders}</small>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--gold-light)' }}>
                {stats.totalOrders}
              </div>
            </div>
            <div className="standard-card" style={{ padding: 16 }}>
              <small style={{ color: 'var(--text-muted)' }}>{adm.totalRevenue}</small>
              <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>
                {formatAmd(stats.totalRevenueAmd)}
              </div>
            </div>
            <div className="standard-card" style={{ padding: 16 }}>
              <small style={{ color: 'var(--text-muted)' }}>{adm.swatchCount}</small>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#90d5ff' }}>
                {stats.swatchRequests}
              </div>
            </div>
            <div className="standard-card" style={{ padding: 16 }}>
              <small style={{ color: 'var(--text-muted)' }}>{adm.alerts}</small>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f6c978' }}>
                {stats.securityAlerts}
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'orders' ? 'btn-gold' : 'btn-outline'}`}
            onClick={() => setTab('orders')}
          >
            <Package size={15} />
            {adm.tabOrders} ({orders.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'swatches' ? 'btn-gold' : 'btn-outline'}`}
            onClick={() => setTab('swatches')}
          >
            <SwatchBook size={15} />
            {adm.tabSwatches} ({swatches.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'audit' ? 'btn-gold' : 'btn-outline'}`}
            onClick={() => setTab('audit')}
          >
            <ShieldAlert size={15} />
            {adm.tabAudit} ({logs.length})
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>{t.accountModal.loading}</p>
        ) : tab === 'orders' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{adm.colCode}</th>
                  <th>{adm.colCustomer}</th>
                  <th>{adm.colItem}</th>
                  <th>{adm.colAmount}</th>
                  <th>{adm.colStatus}</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)' }}>
                      {adm.emptyOrders}
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.order_number}>
                      <td>
                        <strong style={{ color: 'var(--gold-light)' }}>{o.order_number}</strong>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {o.created_at?.slice(0, 16)}
                        </div>
                      </td>
                      <td>
                        <div>{o.customer_name}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {o.customer_phone} · {o.delivery_city}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{o.product_name_hy}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {o.color_label_hy} · {o.quality_label_hy} · {o.size_label_hy} (×{o.quantity})
                        </div>
                      </td>
                      <td>
                        <strong>{formatAmd(o.total_price_amd)}</strong>
                      </td>
                      <td>
                        <select
                          className="input"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          value={o.status}
                          disabled={savingOrder === o.order_number}
                          onChange={(e) => handleStatusChange(o.order_number, e.target.value)}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {t.statuses[st] || st}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : tab === 'swatches' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{adm.colCode}</th>
                  <th>{adm.colCustomer}</th>
                  <th>{adm.colModel}</th>
                  <th>{adm.colColors}</th>
                  <th>{adm.colAddress}</th>
                </tr>
              </thead>
              <tbody>
                {swatches.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--text-muted)' }}>
                      {adm.emptySwatches}
                    </td>
                  </tr>
                ) : (
                  swatches.map((s) => (
                    <tr key={s.request_code}>
                      <td>
                        <strong style={{ color: 'var(--gold-light)' }}>{s.request_code}</strong>
                      </td>
                      <td>
                        {s.customer_name} ({s.customer_phone})
                      </td>
                      <td>{s.product_slug}</td>
                      <td>{s.selectedColors.join(', ')}</td>
                      <td>{s.delivery_address}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{adm.colTime}</th>
                  <th>{adm.colEvent}</th>
                  <th>{adm.colSeverity}</th>
                  <th>IP</th>
                  <th>{adm.colDetails}</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((lg) => (
                  <tr key={lg.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.76rem' }}>{lg.created_at}</td>
                    <td>
                      <strong>{lg.action}</strong>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          lg.severity === 'critical'
                            ? 'status-cancelled'
                            : lg.severity === 'warn'
                              ? 'status-pending_review'
                              : 'status-delivered'
                        }`}
                      >
                        {lg.severity}
                      </span>
                    </td>
                    <td>{lg.ip_address}</td>
                    <td style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {lg.details_json}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

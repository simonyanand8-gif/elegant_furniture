import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldAlert,
  Package,
  SwatchBook,
  RefreshCw,
  Trash2,
  ArrowUpDown,
  Database,
  AlertTriangle
} from 'lucide-react';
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
  const [sortDir, setSortDir] = useState('desc');
  const [stats, setStats] = useState(null);
  const [storage, setStorage] = useState(null);
  const [orders, setOrders] = useState([]);
  const [swatches, setSwatches] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingOrder, setSavingOrder] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState('');
  const [deletingKey, setDeletingKey] = useState('');

  const adm = t.adminModal;

  const loadAll = async (nextSort = sortDir) => {
    setLoading(true);
    setError('');
    try {
      const [ov, ord, sw, lg] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest(`/api/admin/orders?sort=${nextSort}`),
        apiRequest('/api/admin/swatches'),
        apiRequest('/api/admin/audit-logs')
      ]);
      setStats(ov.stats);
      setStorage(ov.storage || null);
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
    loadAll(sortDir);
  }, [sortDir]);

  const handleStatusChange = async (orderNumber, newStatus) => {
    setSavingOrder(orderNumber);
    try {
      const data = await apiRequest(`/api/admin/orders/${orderNumber}/status`, {
        method: 'PATCH',
        body: { status: newStatus }
      });
      setOrders((prev) => prev.map((o) => (o.order_number === orderNumber ? data.order : o)));
      const ov = await apiRequest('/api/admin/overview');
      setStats(ov.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingOrder('');
    }
  };

  const handleDeleteOrder = async (orderNumber) => {
    setDeletingKey(`order:${orderNumber}`);
    setError('');
    try {
      await apiRequest(`/api/admin/orders/${orderNumber}`, { method: 'DELETE' });
      setOrders((prev) => prev.filter((o) => o.order_number !== orderNumber));
      setConfirmDeleteKey('');
      const [ov, lg] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/audit-logs')
      ]);
      setStats(ov.stats);
      setLogs(lg.logs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingKey('');
    }
  };

  const handleDeleteSwatch = async (requestCode) => {
    setDeletingKey(`swatch:${requestCode}`);
    setError('');
    try {
      await apiRequest(`/api/admin/swatches/${requestCode}`, { method: 'DELETE' });
      setSwatches((prev) => prev.filter((s) => s.request_code !== requestCode));
      setConfirmDeleteKey('');
      const ov = await apiRequest('/api/admin/overview');
      setStats(ov.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingKey('');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-panel wide">
        <div className="modal-header">
          <h3>{adm.title}</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => loadAll(sortDir)}>
              <RefreshCw size={14} />
            </button>
            <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Storage Persistence Status Indicator */}
        {storage && (
          <div
            className={storage.isPersistentCloud ? 'alert-success' : 'alert-error'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.82rem',
              marginBottom: 16
            }}
          >
            {storage.isPersistentCloud ? <Database size={16} /> : <AlertTriangle size={16} />}
            <span>
              {storage.engine === 'postgres'
                ? adm.storageCloud
                : storage.isPersistentCloud
                  ? adm.storageLocal
                  : adm.storageRenderWarn}
            </span>
          </div>
        )}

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

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 16
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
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

          {tab === 'orders' && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
            >
              <ArrowUpDown size={14} />
              {sortDir === 'desc' ? adm.sortNewest : adm.sortOldest}
            </button>
          )}
        </div>

        {loading ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton-dark" style={{ height: 64, borderRadius: 10 }} />
            ))}
          </div>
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
                  <th>{adm.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-muted)' }}>
                      {adm.emptyOrders}
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => {
                    const rowKey = `order:${o.order_number}`;
                    const isConfirming = confirmDeleteKey === rowKey;
                    const isDeleting = deletingKey === rowKey;
                    return (
                      <tr key={o.order_number}>
                        <td>
                          <strong style={{ color: 'var(--gold-light)' }}>{o.order_number}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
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
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <strong>{formatAmd(o.total_price_amd)}</strong>
                        </td>
                        <td>
                          <select
                            className="input"
                            style={{ padding: '6px 10px', fontSize: '0.8rem', minWidth: 148 }}
                            value={o.status}
                            disabled={savingOrder === o.order_number || isDeleting}
                            onChange={(e) => handleStatusChange(o.order_number, e.target.value)}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {t.statuses[st] || st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          {isConfirming ? (
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{
                                  background: 'var(--danger)',
                                  color: '#fff',
                                  padding: '6px 10px'
                                }}
                                disabled={isDeleting}
                                onClick={() => handleDeleteOrder(o.order_number)}
                              >
                                {isDeleting ? '...' : adm.confirmDelete}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '6px 10px' }}
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteKey('')}
                              >
                                {adm.cancelBtn}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{
                                borderColor: 'rgba(217, 83, 79, 0.45)',
                                color: '#ffb4b1',
                                padding: '6px 10px'
                              }}
                              title={adm.deleteBtn}
                              onClick={() => setConfirmDeleteKey(rowKey)}
                            >
                              <Trash2 size={14} />
                              <span>{adm.deleteBtn}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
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
                  <th>{adm.colActions}</th>
                </tr>
              </thead>
              <tbody>
                {swatches.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--text-muted)' }}>
                      {adm.emptySwatches}
                    </td>
                  </tr>
                ) : (
                  swatches.map((s) => {
                    const rowKey = `swatch:${s.request_code}`;
                    const isConfirming = confirmDeleteKey === rowKey;
                    const isDeleting = deletingKey === rowKey;
                    return (
                      <tr key={s.request_code}>
                        <td>
                          <strong style={{ color: 'var(--gold-light)' }}>{s.request_code}</strong>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                            {s.created_at?.slice(0, 16)}
                          </div>
                        </td>
                        <td>
                          {s.customer_name} ({s.customer_phone})
                        </td>
                        <td>{s.product_slug}</td>
                        <td>{s.selectedColors.join(', ')}</td>
                        <td>{s.delivery_address}</td>
                        <td>
                          {isConfirming ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{ background: 'var(--danger)', color: '#fff', padding: '6px 10px' }}
                                disabled={isDeleting}
                                onClick={() => handleDeleteSwatch(s.request_code)}
                              >
                                {isDeleting ? '...' : adm.confirmDelete}
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                style={{ padding: '6px 10px' }}
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteKey('')}
                              >
                                {adm.cancelBtn}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{
                                borderColor: 'rgba(217, 83, 79, 0.45)',
                                color: '#ffb4b1',
                                padding: '6px 10px'
                              }}
                              onClick={() => setConfirmDeleteKey(rowKey)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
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

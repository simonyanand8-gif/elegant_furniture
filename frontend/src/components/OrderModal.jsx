import React, { useState } from 'react';
import { X, ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatAmd } from '../i18n/translations.js';

export default function OrderModal({ selection, lang, t, onClose }) {
  const { user } = useAuth();
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '+374 ');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [deliveryCity, setDeliveryCity] = useState('Երևան');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('showroom_deposit');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  if (!selection) return null;

  const om = t.orderModal;
  const { product, color, quality, size, finish, quantity, totalPriceAmd, estimatedDays, warrantyYears } = selection;
  const getField = (item, key) => item?.[`${key}_${lang}`] || item?.[`${key}_hy`] || item?.[`${key}_en`] || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest('/api/orders', {
        method: 'POST',
        body: {
          productSlug: product.slug,
          colorCode: color.code,
          qualityCode: quality.code,
          sizeCode: size.code,
          finishCode: finish.code,
          quantity,
          customerName,
          customerPhone,
          customerEmail,
          deliveryCity,
          deliveryAddress,
          paymentMethod,
          notes
        }
      });
      setConfirmedOrder(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-panel">
        <div className="modal-header">
          <h3>{confirmedOrder ? om.titleDone : om.titleNew}</h3>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {confirmedOrder ? (
          <div>
            <div className="alert-success">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                <CheckCircle2 size={18} />
                {om.savedMsg}
              </div>
              <div>
                {om.codeLabel}{' '}
                <strong style={{ fontSize: '1.1rem', color: '#fff' }}>{confirmedOrder.orderNumber}</strong>
              </div>
              <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
                {om.saveHint} <strong>{confirmedOrder.phoneLast4}</strong>).
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '130px 1fr',
                gap: 16,
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: '#0e0e12',
                border: '1px solid var(--border-gold)',
                marginBottom: 18
              }}
            >
              <img
                src={confirmedOrder.previewImage}
                alt={confirmedOrder.productNameHy}
                style={{ width: 130, height: 98, objectFit: 'cover', borderRadius: 10 }}
              />
              <div style={{ fontSize: '0.86rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--gold-light)', fontSize: '1rem' }}>
                  {product.name[lang] || confirmedOrder.productNameHy}
                </div>
                <div>{om.color} {getField(color, 'label')}</div>
                <div>{om.quality} {getField(quality, 'label')}</div>
                <div>{om.size} {getField(size, 'label')} × {confirmedOrder.quantity}</div>
                <div>{om.finish} {getField(finish, 'label')}</div>
                <div style={{ marginTop: 6, fontWeight: 700, fontSize: '1.05rem', color: '#fff' }}>
                  {om.verifiedTotal} {formatAmd(confirmedOrder.totalPriceAmd)}
                </div>
              </div>
            </div>

            <button type="button" className="btn btn-gold" style={{ width: '100%' }} onClick={onClose}>
              {om.closeReturn}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '112px 1fr',
                gap: 14,
                padding: 14,
                borderRadius: 'var(--radius-md)',
                background: '#0e0e12',
                border: '1px solid var(--border-gold)',
                marginBottom: 18
              }}
            >
              <img
                src={color.image}
                alt={product.name[lang] || product.name.hy}
                style={{ width: 112, height: 86, objectFit: 'cover', borderRadius: 8 }}
              />
              <div style={{ fontSize: '0.83rem' }}>
                <strong style={{ color: 'var(--gold-light)', fontSize: '0.96rem' }}>
                  {product.name[lang] || product.name.hy}
                </strong>
                <div style={{ color: '#dcd5c9', marginTop: 3 }}>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: color.hex,
                      marginRight: 6
                    }}
                  />
                  {getField(color, 'label')} · {getField(quality, 'label')}
                </div>
                <div style={{ color: 'var(--text-muted)' }}>
                  {getField(size, 'label')} · {getField(finish, 'label')} · ×{quantity}
                </div>
                <div style={{ marginTop: 6, color: '#fff', fontWeight: 700 }}>
                  {formatAmd(totalPriceAmd)} · {estimatedDays} {t.studio.days} · {warrantyYears} {t.studio.years}
                </div>
              </div>
            </div>

            {error && <div className="alert-error">{error}</div>}

            <div className="form-grid-2" style={{ marginBottom: 14 }}>
              <div className="field-group">
                <label>{om.fullName}</label>
                <input
                  type="text"
                  className="input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={om.fullNamePh}
                  required
                />
              </div>
              <div className="field-group">
                <label>{om.phone}</label>
                <input
                  type="tel"
                  className="input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+374 99 123456"
                  required
                />
              </div>
            </div>

            <div className="form-grid-2" style={{ marginBottom: 14 }}>
              <div className="field-group">
                <label>{om.email}</label>
                <input
                  type="email"
                  className="input"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                />
              </div>
              <div className="field-group">
                <label>{om.city}</label>
                <select
                  className="input"
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                >
                  {om.cities.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 14 }}>
              <label>{om.address}</label>
              <input
                type="text"
                className="input"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder={om.addressPh}
                required
              />
            </div>

            <div className="field-group" style={{ marginBottom: 14 }}>
              <label>{om.payment}</label>
              <select
                className="input"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {Object.entries(t.payments).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group" style={{ marginBottom: 18 }}>
              <label>{om.notes}</label>
              <textarea
                className="input"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={om.notesPh}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.78rem',
                color: '#9ce6be',
                marginBottom: 16
              }}
            >
              <Lock size={14} />
              <span>{om.securityNote}</span>
            </div>

            <button type="submit" className="btn btn-gold btn-lg" style={{ width: '100%' }} disabled={submitting}>
              <ShieldCheck size={18} />
              {submitting ? om.submitting : `${om.confirmBtn} (${formatAmd(totalPriceAmd)})`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

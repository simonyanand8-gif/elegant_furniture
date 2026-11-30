import React, { useState } from 'react';
import { X, SwatchBook, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function SwatchRequestModal({ swatchContext, lang, t, onClose }) {
  const { user } = useAuth();
  const [selectedColors, setSelectedColors] = useState(
    swatchContext ? [swatchContext.initialColorCode] : []
  );
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '+374 ');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successCode, setSuccessCode] = useState('');

  if (!swatchContext) return null;
  const { product, quality } = swatchContext;
  const sm = t.swatchModal;
  const om = t.orderModal;

  const toggleColor = (code) => {
    setSelectedColors((prev) => {
      if (prev.includes(code)) {
        return prev.length > 1 ? prev.filter((c) => c !== code) : prev;
      }
      if (prev.length >= 4) return prev;
      return [...prev, code];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/orders/swatches', {
        method: 'POST',
        body: {
          productSlug: product.slug,
          selectedColors,
          qualityCode: quality.code,
          customerName,
          customerPhone,
          deliveryAddress
        }
      });
      setSuccessCode(data.requestCode);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-panel">
        <div className="modal-header">
          <h3>{sm.title}</h3>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {successCode ? (
          <div>
            <div className="alert-success">
              <CheckCircle2 size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {sm.success} <strong>{successCode}</strong>. {sm.successTail}
            </div>
            <button type="button" className="btn btn-gold" style={{ width: '100%' }} onClick={onClose}>
              {sm.close}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 0 }}>
              {sm.descPrefix} <strong>{product.name[lang] || product.name.hy}</strong> {sm.descSuffix}
            </p>

            {error && <div className="alert-error">{error}</div>}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
              {product.options.colors.map((c) => {
                const picked = selectedColors.includes(c.code);
                return (
                  <button
                    key={c.code}
                    type="button"
                    className={`btn btn-sm ${picked ? 'btn-gold' : 'btn-outline'}`}
                    onClick={() => toggleColor(c.code)}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: c.hex,
                        border: '1px solid rgba(255,255,255,0.6)'
                      }}
                    />
                    {c[`label_${lang}`] || c.label_hy}
                  </button>
                );
              })}
            </div>

            <div className="form-grid-2" style={{ marginBottom: 14 }}>
              <div className="field-group">
                <label>{om.fullName}</label>
                <input
                  type="text"
                  className="input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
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
                  required
                />
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 18 }}>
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

            <button type="submit" className="btn btn-gold" style={{ width: '100%' }} disabled={loading}>
              <SwatchBook size={17} />
              {loading ? sm.submitting : sm.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

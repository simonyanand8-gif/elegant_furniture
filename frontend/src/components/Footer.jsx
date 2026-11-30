import React from 'react';
import { ShieldCheck, MapPin, Phone, Mail } from 'lucide-react';

export default function Footer({ t }) {
  const f = t.footer;
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand-lockup" style={{ marginBottom: 14 }}>
              <div className="brand-logo-wrap">
                <img src="/images/logo.jpg" alt="Elegant Furniture" />
              </div>
              <div>
                <div className="brand-title">Elegant Furniture</div>
                <div className="brand-domain">elegantfurniture.am</div>
              </div>
            </div>
            <p style={{ fontSize: '0.86rem', maxWidth: 380, margin: 0 }}>{f.about}</p>
          </div>

          <div>
            <h4>{f.contactsTitle}</h4>
            <div style={{ display: 'grid', gap: 9, fontSize: '0.86rem' }}>
              <div>
                <MapPin size={14} style={{ verticalAlign: 'middle', marginRight: 7, color: 'var(--gold)' }} />
                {f.location}
              </div>
              <div>
                <Phone size={14} style={{ verticalAlign: 'middle', marginRight: 7, color: 'var(--gold)' }} />
                +374 (10) 00-00-00 · +374 (99) 00-00-00
              </div>
              <div>
                <Mail size={14} style={{ verticalAlign: 'middle', marginRight: 7, color: 'var(--gold)' }} />
                orders@elegantfurniture.am
              </div>
            </div>
          </div>

          <div>
            <h4>{f.securityTitle}</h4>
            <p style={{ fontSize: '0.84rem', margin: '0 0 12px' }}>{f.securityDesc}</p>
            <div className="security-pill">
              <ShieldCheck size={14} />
              <span>Strict OWASP-Hardened Backend</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Elegant Furniture · elegantfurniture.am</span>
          <span>{f.rights}</span>
        </div>
      </div>
    </footer>
  );
}

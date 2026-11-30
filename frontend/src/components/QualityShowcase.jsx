import React from 'react';
import { Award, Layers, ShieldCheck, Trees } from 'lucide-react';

const ICONS = [Award, Trees, Layers, ShieldCheck];

export default function QualityShowcase({ t }) {
  return (
    <section id="standards" className="standards-section">
      <div className="container">
        <div className="section-header on-dark">
          <div className="eyebrow">
            <Award size={14} />
            {t.standards.eyebrow}
          </div>
          <h2>{t.standards.title}</h2>
          <p>{t.standards.subtitle}</p>
        </div>

        <div className="standards-grid">
          {t.standards.items.map((item, idx) => {
            const Icon = ICONS[idx % ICONS.length];
            return (
              <article key={item.title} className="standard-card">
                <div className="standard-icon">
                  <Icon size={22} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

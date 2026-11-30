import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

export default function SeoFaqSection({ t }) {
  const [openIdx, setOpenIdx] = useState(0);
  const faq = t.faq;

  if (!faq) return null;

  return (
    <section id="faq" className="faq-section" aria-labelledby="faq-heading">
      <div className="container">
        <div className="section-header on-dark">
          <div className="eyebrow">
            <HelpCircle size={14} />
            {faq.eyebrow}
          </div>
          <h2 id="faq-heading">{faq.title}</h2>
          <p>{faq.subtitle}</p>
        </div>

        <div className="faq-grid">
          <div className="faq-list">
            {faq.items.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <article key={item.q} className={`faq-item ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={18} className="faq-chevron" />
                  </button>
                  {isOpen && <div className="faq-answer">{item.a}</div>}
                </article>
              );
            })}
          </div>

          <aside className="seo-showroom-box">
            <h3>{faq.showroomTitle}</h3>
            <p>{faq.showroomText1}</p>
            <p>{faq.showroomText2}</p>
            <div className="seo-tag-cloud">
              {faq.tags.map((tag) => (
                <a key={tag} href="#order-studio" className="seo-tag">
                  {tag}
                </a>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

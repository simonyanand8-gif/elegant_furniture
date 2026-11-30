import React from 'react';
import { ShieldCheck, Sparkles, ArrowRight, Search } from 'lucide-react';

export default function Hero({ t }) {
  return (
    <section id="top" className="hero">
      <div className="hero-bg">
        <img
          src="/images/hero-showroom.jpg"
          alt="Elegant Furniture — Պրեմիում կահույքի սրահ Երևանում"
          fetchPriority="high"
          decoding="async"
        />
        <div className="hero-overlay" />
      </div>

      <div className="container hero-content">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} />
            {t.hero.eyebrow}
          </div>

          <h1>
            {t.hero.titleStart} <span>{t.hero.titleGold}</span>
          </h1>

          <p className="hero-lead">{t.hero.lead}</p>

          <div className="hero-cta-row">
            <a href="#order-studio" className="btn btn-gold btn-lg">
              {t.hero.ctaPrimary}
              <ArrowRight size={18} />
            </a>
            <a href="#track-order" className="btn btn-outline btn-lg">
              <Search size={17} />
              {t.hero.ctaSecondary}
            </a>
          </div>

          <div className="hero-metrics">
            <div className="hero-metric">
              <strong>{t.hero.m1Val}</strong>
              <span>{t.hero.m1Label}</span>
            </div>
            <div className="hero-metric">
              <strong>{t.hero.m2Val}</strong>
              <span>{t.hero.m2Label}</span>
            </div>
            <div className="hero-metric">
              <strong>{t.hero.m3Val}</strong>
              <span>{t.hero.m3Label}</span>
            </div>
          </div>
        </div>

        <aside className="hero-crest-card">
          <div className="hero-crest-img">
            <img src="/images/logo.jpg" alt="Elegant Furniture Official Crest" />
          </div>
          <h3>{t.hero.crestTitle}</h3>
          <p>{t.hero.crestDesc}</p>
          <div className="security-pill">
            <ShieldCheck size={15} />
            <span>{t.hero.securityBadge}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}

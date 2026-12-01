import React, { useEffect, useState } from 'react';

export default function Preloader({ catalogReady, lang }) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxElapsed, setMaxElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    // Graceful minimum showcase so the luxury logo animation completes cleanly
    const minTimer = setTimeout(() => setMinElapsed(true), 950);
    // Strict upper cap so the user is never stuck waiting if backend is waking up
    const maxTimer = setTimeout(() => setMaxElapsed(true), 1850);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if ((minElapsed && catalogReady) || maxElapsed) {
      setExiting(true);
      const unmountTimer = setTimeout(() => setMounted(false), 580);
      return () => clearTimeout(unmountTimer);
    }
    return undefined;
  }, [minElapsed, catalogReady, maxElapsed]);

  if (!mounted) return null;

  const tagline =
    lang === 'en'
      ? 'Bespoke Luxury Furniture House'
      : lang === 'ru'
        ? 'Дом Авторской Мебели Люкс'
        : 'Հեղինակային Լյուքս Կահույքի Տուն';

  return (
    <div
      className={`ef-preloader ${exiting ? 'ef-preloader-exit' : ''}`}
      role="status"
      aria-label="Loading Elegant Furniture"
    >
      <div className="ef-preloader-glow" />

      <div className="ef-preloader-core">
        <div className="ef-preloader-emblem">
          <span className="ef-preloader-ring ef-preloader-ring-outer" />
          <span className="ef-preloader-ring ef-preloader-ring-inner" />
          <div className="ef-preloader-logo">
            <img src="/images/logo.jpg" alt="Elegant Furniture" />
            <span className="ef-preloader-sheen" />
          </div>
        </div>

        <div className="ef-preloader-brand">Elegant Furniture</div>
        <div className="ef-preloader-tagline">{tagline}</div>

        <div className="ef-preloader-bar-track">
          <div className={`ef-preloader-bar-fill ${exiting ? 'done' : ''}`} />
        </div>
      </div>
    </div>
  );
}

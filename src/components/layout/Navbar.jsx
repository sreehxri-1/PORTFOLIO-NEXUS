import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, Lock, Compass } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

const NAV_ITEMS = [
  { id: 'park', label: 'Park Map' },
  { id: 'about', label: 'About' },
  { id: 'education', label: 'Journey' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'music', label: 'Creative' },
  { id: 'certificates', label: 'Awards' },
  { id: 'contact', label: 'Contact' },
];

export default function Navbar() {
  const { data, activeZone, navigateToSection } = usePortfolio();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (id) => {
    setMobileOpen(false);
    navigateToSection(id);
  };

  return (
    <header className={`park-nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="container park-nav-inner">
        <a
          href="#park"
          className="brand-mark"
          onClick={(e) => {
            e.preventDefault();
            handleNav('park');
          }}
        >
          <span className="brand-dot" aria-hidden="true" />
          <span>{data.profile.park_title || 'SREEHARI LAND'}</span>
        </a>

        <nav className="nav-links" aria-label="Primary Portfolio Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link-btn ${activeZone === item.id ? 'active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '0.48rem 0.9rem', fontSize: '0.82rem' }}
            onClick={() => handleNav('resume')}
          >
            <Compass size={14} /> Resume
          </button>

          <Link
            to="/admin"
            className="btn btn-accent"
            style={{ padding: '0.48rem 0.9rem', fontSize: '0.82rem' }}
          >
            <Lock size={14} /> Admin CMS
          </Link>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer glass-card" role="dialog" aria-label="Mobile Navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-link-btn"
              style={{ textAlign: 'left', fontSize: '1rem', padding: '0.65rem 0.9rem' }}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}

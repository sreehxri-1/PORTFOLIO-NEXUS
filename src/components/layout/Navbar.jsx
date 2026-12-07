import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, Lock, FileText } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

const NAV_ITEMS = [
  { id: 'nexus-hero', label: 'Core' },
  { id: 'about', label: 'About' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'tech-lab', label: 'Tech Lab' },
  { id: 'creative', label: 'Creative' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'connection', label: 'Connect' },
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
          href="#nexus-hero"
          className="brand-mark"
          onClick={(e) => {
            e.preventDefault();
            handleNav('nexus-hero');
          }}
        >
          <span className="brand-dot" aria-hidden="true" />
          <span>{data.profile.park_title || 'SREEHARI J P // NEXUS'}</span>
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
            style={{ padding: '0.46rem 0.9rem', fontSize: '0.8rem' }}
            onClick={() => handleNav('resume')}
          >
            <FileText size={14} /> Resume
          </button>

          <Link
            to="/admin"
            className="btn btn-accent"
            style={{ padding: '0.46rem 0.9rem', fontSize: '0.8rem' }}
          >
            <Lock size={14} /> CMS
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
              style={{ textAlign: 'left', fontSize: '0.98rem', padding: '0.65rem 0.9rem' }}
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

import React, { Component, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Compass, Eye, Sparkles, ArrowDown } from 'lucide-react';
import AmusementParkScene from './AmusementParkScene';
import { PARK_ZONES } from '../../data/seedData';
import { usePortfolio } from '../../context/PortfolioContext';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default function ParkLanding() {
  const {
    data,
    activeZone,
    setActiveZone,
    navigateToSection,
    parkViewMode,
    setParkViewMode,
  } = usePortfolio();

  const { profile } = data;

  const handleZoneClick = (zoneId) => {
    setActiveZone(zoneId);
    const zone = PARK_ZONES.find((z) => z.id === zoneId);
    if (zone) {
      navigateToSection(zone.sectionId);
    }
  };

  const mapFallback = (
    <div className="container park-2d-map glass-card" role="region" aria-label="2D Park Directory">
      {PARK_ZONES.map((zone) => (
        <button
          key={zone.id}
          type="button"
          className="park-2d-card"
          style={{ '--zone-color': zone.color }}
          onClick={() => handleZoneClick(zone.id)}
        >
          <div className="zone-ticket-cat">{zone.category}</div>
          <div className="zone-ticket-name">{zone.name}</div>
          <div className="zone-ticket-sub" style={{ marginTop: '0.25rem' }}>
            {zone.subtitle}
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0.55rem 0 0' }}>
            {zone.description}
          </p>
        </button>
      ))}
    </div>
  );

  return (
    <section id="park" className="park-hero" aria-label="SREEHARI LAND 3D Park Navigator">
      {parkViewMode === '3d' && (
        <div className="park-canvas-wrap" aria-hidden="true">
          <WebGLErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Canvas
                dpr={[1, 1.75]}
                camera={{ position: [0, 7.2, 15.5], fov: 46 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
              >
                <AmusementParkScene
                  activeZone={activeZone}
                  onSelectZone={(zoneId) => {
                    setActiveZone(zoneId);
                    navigateToSection(zoneId);
                  }}
                />
              </Canvas>
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      )}

      <div className="park-hero-vignette" />

      {/* Top HUD */}
      <div className="container park-hero-hud">
        <div className="hero-top-grid">
          <div className="interactive">
            <span className="hero-badge">
              <Sparkles size={14} /> {profile.availability}
            </span>
            <h1 className="hero-title">
              Welcome to <span>{profile.park_title || 'SREEHARI LAND'}</span>
            </h1>
            <p className="hero-subheadline">{profile.subheadline}</p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.35rem' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigateToSection('projects')}
              >
                Explore Engineering Rides <ArrowDown size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigateToSection('contact')}
              >
                Resume &amp; Contact
              </button>
            </div>
          </div>

          <div className="park-mode-panel interactive">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setParkViewMode(parkViewMode === '3d' ? '2d' : '3d')}
              aria-pressed={parkViewMode === '2d'}
            >
              {parkViewMode === '3d' ? (
                <>
                  <Eye size={16} /> Accessible 2D Map
                </>
              ) : (
                <>
                  <Compass size={16} /> Launch 3D Park
                </>
              )}
            </button>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {parkViewMode === '3d'
                ? 'Drag to orbit • Click any pavilion or ticket below'
                : 'Keyboard-friendly fast directory mode'}
            </span>
          </div>
        </div>
      </div>

      {parkViewMode === '2d' && mapFallback}

      {/* Bottom Park Attraction Ticket Rail */}
      <div className="container park-bottom-dock">
        <div className="zone-rail" role="navigation" aria-label="Park Pavilions">
          {PARK_ZONES.map((zone) => (
            <button
              key={zone.id}
              type="button"
              className={`zone-ticket ${activeZone === zone.id ? 'active' : ''}`}
              style={{ '--zone-color': zone.color }}
              onMouseEnter={() => setActiveZone(zone.id)}
              onFocus={() => setActiveZone(zone.id)}
              onClick={() => handleZoneClick(zone.id)}
            >
              <div className="zone-ticket-cat">{zone.category}</div>
              <div className="zone-ticket-name">{zone.name}</div>
              <div className="zone-ticket-sub">{zone.subtitle}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

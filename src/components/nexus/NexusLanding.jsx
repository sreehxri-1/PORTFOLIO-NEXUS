import React, { Component, Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowRight, Compass, Eye, Layers } from 'lucide-react';
import NexusOrbitalCore from './NexusOrbitalCore';
import { NEXUS_PILLARS } from '../../data/portfolioData';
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

export default function NexusLanding() {
  const {
    data,
    activeZone,
    setActiveZone,
    navigateToSection,
    parkViewMode,
    setParkViewMode,
    reducedMotion,
  } = usePortfolio();

  const { profile } = data;
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const handlePillarSelect = (pillar) => {
    setActiveZone(pillar.id);
    navigateToSection(pillar.sectionId);
  };

  const show2DFallback = parkViewMode === '2d' || webglUnavailable;

  const directory2D = (
    <div
      className="container park-2d-map glass-card"
      role="region"
      aria-label="NEXUS Accessible 2D Dimension Index"
    >
      {NEXUS_PILLARS.map((pillar) => (
        <button
          key={pillar.id}
          type="button"
          className="park-2d-card"
          onClick={() => handlePillarSelect(pillar)}
        >
          <div className="zone-ticket-cat">
            <span>{pillar.index}</span>
            <span>{pillar.category}</span>
          </div>
          <div className="zone-ticket-name">{pillar.name}</div>
          <div className="zone-ticket-sub">{pillar.subtitle}</div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.65rem 0 0' }}>
            {pillar.description}
          </p>
        </button>
      ))}
    </div>
  );

  return (
    <section id="nexus-hero" className="park-hero" aria-label="NEXUS Portal Experience">
      {!show2DFallback && (
        <div className="park-canvas-wrap" aria-hidden="true">
          <WebGLErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Canvas
                shadows
                dpr={[1, 1.5]}
                camera={{ position: [2.35, 1.4, 8.6], fov: 42 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
                onCreated={({ gl }) => {
                  if (!gl) setWebglUnavailable(true);
                }}
              >
                <NexusOrbitalCore
                  activeZone={activeZone}
                  reducedMotion={reducedMotion}
                  avatarUrl={profile.orbit_avatar_url || `${import.meta.env.BASE_URL}sreehari-profile.jpg`}
                  onHoverZone={(id) => setActiveZone(id)}
                  onSelectZone={(id) => {
                    const match = NEXUS_PILLARS.find((p) => p.id === id);
                    if (match) handlePillarSelect(match);
                  }}
                />
              </Canvas>
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      )}

      <div className="park-hero-vignette" />

      {/* Left Editorial Hero + Top-Right Accessibility Toggle */}
      <div className="container park-hero-hud">
        <div className="hero-top-grid">
          <div className="hero-copy-col interactive">
            <span className="hero-badge">
              <span>{profile.park_title || 'SREEHARI J P // NEXUS'}</span>
            </span>

            <h1 className="hero-title">
              <span>{profile.headline || 'BEYOND THE ORDINARY.'}</span>
            </h1>

            <p className="hero-tagline">
              {profile.subheadline || 'MCA Student • Software Development • Creative Studio'}
            </p>

            <p className="hero-subheadline">
              {profile.hero_intro ||
                'Personal portfolio and digital universe of Sreehari J P.'}
            </p>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-primary hero-cta-enter"
                onClick={() => navigateToSection('about')}
              >
                ENTER NEXUS <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary hero-cta-explore"
                onClick={() => navigateToSection('projects')}
              >
                <Compass size={16} /> EXPLORE MY WORK
              </button>
            </div>
          </div>

          <div className="park-mode-panel interactive">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.48rem 0.95rem', fontSize: '0.78rem' }}
              onClick={() => setParkViewMode(parkViewMode === '3d' ? '2d' : '3d')}
              aria-pressed={show2DFallback}
            >
              {show2DFallback ? (
                <>
                  <Layers size={14} /> 3D Portal View
                </>
              ) : (
                <>
                  <Eye size={14} /> 2D Index
                </>
              )}
            </button>
            {!show2DFallback && (
              <span
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                Drag to orbit • Click gateway node
              </span>
            )}
          </div>
        </div>
      </div>

      {show2DFallback && directory2D}

      {/* Bottom Four-Gateway Spatial Dock */}
      <div id="nexus-pillars-dock" className="container park-bottom-dock">
        <div className="nexus-pillar-rail" role="navigation" aria-label="NEXUS Orbital Gateways">
          {NEXUS_PILLARS.map((pillar) => (
            <button
              key={pillar.id}
              type="button"
              className={`zone-ticket ${activeZone === pillar.id ? 'active' : ''}`}
              onMouseEnter={() => setActiveZone(pillar.id)}
              onFocus={() => setActiveZone(pillar.id)}
              onClick={() => handlePillarSelect(pillar)}
            >
              <div className="zone-ticket-cat">
                <span>{pillar.index}</span>
                <span>{pillar.category}</span>
              </div>
              <div className="zone-ticket-name">{pillar.name}</div>
              <div className="zone-ticket-sub">{pillar.subtitle}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

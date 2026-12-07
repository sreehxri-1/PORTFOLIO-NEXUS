import React, { Component, Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ArrowRight, Compass, Eye, Layers } from 'lucide-react';
import NexusOrbitalCore from './NexusOrbitalCore';
import { NEXUS_PILLARS } from '../../data/seedData';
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
  } = usePortfolio();

  const { profile } = data;
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const handlePillarSelect = (pillar) => {
    setActiveZone(pillar.id);
    navigateToSection(pillar.sectionId);
  };

  const handleExploreClick = () => {
    setActiveZone('tech-lab');
    const dock = document.getElementById('nexus-pillars-dock');
    if (dock) {
      dock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    if (parkViewMode === '3d') {
      setParkViewMode('2d');
    } else {
      navigateToSection('projects');
    }
  };

  const show2DFallback = parkViewMode === '2d' || webglUnavailable;

  const directory2D = (
    <div
      className="container park-2d-map glass-card"
      role="region"
      aria-label="NEXUS 2D Dimension Index"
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
    <section id="nexus-hero" className="park-hero" aria-label="NEXUS Interactive 3D Universe">
      {!show2DFallback && (
        <div className="park-canvas-wrap" aria-hidden="true">
          <WebGLErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Canvas
                dpr={[1, 1.5]}
                camera={{ position: [0, 2.8, 10.8], fov: 42 }}
                gl={{ antialias: true, powerPreference: 'high-performance' }}
                onCreated={({ gl }) => {
                  if (!gl) setWebglUnavailable(true);
                }}
              >
                <NexusOrbitalCore
                  activeZone={activeZone}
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

      {/* Minimalist Editorial Overlay */}
      <div className="container park-hero-hud">
        <div className="hero-top-grid">
          <div className="interactive">
            <span className="hero-badge">
              <span>{profile.park_title || 'SREEHARI LAND // NEXUS'}</span>
            </span>

            <h1 className="hero-title">
              <span>{profile.headline || 'BEYOND THE ORDINARY.'}</span>
            </h1>

            <p className="hero-subheadline">
              {profile.subheadline || 'Welcome to my universe. Technology meets imagination.'}
            </p>

            <div className="hero-cta-row">
              <button
                type="button"
                className="btn btn-primary hero-cta-enter"
                onClick={() => navigateToSection('about')}
              >
                ENTER <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-secondary hero-cta-explore"
                onClick={handleExploreClick}
              >
                <Compass size={16} /> EXPLORE
              </button>
            </div>
          </div>

          <div className="park-mode-panel interactive">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.52rem 1rem', fontSize: '0.8rem' }}
              onClick={() => setParkViewMode(parkViewMode === '3d' ? '2d' : '3d')}
              aria-pressed={show2DFallback}
            >
              {show2DFallback ? (
                <>
                  <Layers size={15} /> Launch 3D Core
                </>
              ) : (
                <>
                  <Eye size={15} /> Accessible 2D Index
                </>
              )}
            </button>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              {show2DFallback
                ? 'Accessible Spatial Index'
                : 'Drag to orbit • Select orbital node'}
            </span>
          </div>
        </div>
      </div>

      {show2DFallback && directory2D}

      {/* Bottom Four-Pillar Spatial Navigation Dock */}
      <div id="nexus-pillars-dock" className="container park-bottom-dock">
        <div className="nexus-pillar-rail" role="navigation" aria-label="NEXUS Core Dimensions">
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

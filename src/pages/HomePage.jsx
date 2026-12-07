import React, { useCallback, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import CinematicLoader from '../components/CinematicLoader';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import NexusLanding from '../components/nexus/NexusLanding';
import AboutSection from '../components/sections/AboutSection';
import SpaceshipRoadmapSection from '../components/sections/SpaceshipRoadmapSection';
import EducationExperienceSection from '../components/sections/EducationExperienceSection';
import SkillsSection from '../components/sections/SkillsSection';
import ProjectsSection from '../components/sections/ProjectsSection';
import CreativeSections from '../components/sections/CreativeSections';
import CertificatesSection from '../components/sections/CertificatesSection';
import ConnectSection from '../components/sections/ConnectSection';
import { usePortfolio } from '../context/PortfolioContext';

export default function HomePage() {
  const { backendError, dataMode, refreshData } = usePortfolio();
  const [loaderDone, setLoaderDone] = useState(false);

  const handleLoaderComplete = useCallback(() => {
    setLoaderDone(true);
  }, []);

  return (
    <>
      {!loaderDone && (
        <CinematicLoader
          identityName="SREEHARI J P"
          brandTitle="NEXUS"
          portfolioTitle="SREEHARI'S PORTFOLIO"
          tagline="BEYOND THE ORDINARY."
          onComplete={handleLoaderComplete}
        />
      )}

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content">
        <NexusLanding />

        {backendError && (
          <div className="container" style={{ paddingTop: '1.5rem' }}>
            <div className="system-banner" role="alert">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <AlertTriangle size={18} />
                <span>
                  {dataMode === 'unconfigured'
                    ? backendError
                    : `Live database error: ${backendError}`}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.8rem' }}
                onClick={() => refreshData(false)}
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          </div>
        )}

        {/* Identity Anchor */}
        <AboutSection />

        {/* Spaceship Flight Roadmap */}
        <SpaceshipRoadmapSection />

        {/* Pillar 01: Tech Lab */}
        <div id="tech-lab">
          <ProjectsSection />
          <SkillsSection />
        </div>

        {/* Pillar 02: Creative Dimension */}
        <CreativeSections />

        {/* Pillar 03: Achievements */}
        <div id="achievements">
          <EducationExperienceSection />
          <CertificatesSection />
        </div>

        {/* Pillar 04: Connection */}
        <div id="connection">
          <ConnectSection />
        </div>
      </main>

      <Footer />
    </>
  );
}

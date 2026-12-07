import React, { useState } from 'react';
import CinematicLoader from '../components/CinematicLoader';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import ParkLanding from '../components/park/ParkLanding';
import AboutSection from '../components/sections/AboutSection';
import EducationExperienceSection from '../components/sections/EducationExperienceSection';
import SkillsSection from '../components/sections/SkillsSection';
import ProjectsSection from '../components/sections/ProjectsSection';
import CreativeSections from '../components/sections/CreativeSections';
import CertificatesSection from '../components/sections/CertificatesSection';
import ConnectSection from '../components/sections/ConnectSection';
import { usePortfolio } from '../context/PortfolioContext';

export default function HomePage() {
  const { data } = usePortfolio();
  const [loaderDone, setLoaderDone] = useState(false);

  return (
    <>
      {!loaderDone && (
        <CinematicLoader
          parkTitle={data.profile.park_title || 'SREEHARI LAND'}
          onComplete={() => setLoaderDone(true)}
        />
      )}

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <Navbar />

      <main id="main-content">
        <ParkLanding />
        <AboutSection />
        <EducationExperienceSection />
        <SkillsSection />
        <ProjectsSection />
        <CreativeSections />
        <CertificatesSection />
        <ConnectSection />
      </main>

      <Footer />
    </>
  );
}

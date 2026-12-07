import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Linkedin, Youtube, Instagram, Globe, ArrowUp } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function Footer() {
  const { data, dataMode } = usePortfolio();
  const { profile } = data;
  const links = profile.social_links || {};

  const modeLabel =
    dataMode === 'supabase'
      ? 'Supabase Connected'
      : dataMode === 'local'
        ? 'Local Portfolio Data'
        : dataMode === 'unconfigured'
          ? 'Backend Unconfigured'
          : 'Database Offline';

  return (
    <footer className="park-footer">
      <div
        className="container"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            {profile.park_title || 'SREEHARI J P // NEXUS'}
          </strong>
          <span>
            © {new Date().getFullYear()} {profile.full_name}. Engineered with React, Three.js &amp;
            Supabase.
          </span>
          <span className="tag-pill" style={{ fontSize: '0.72rem' }} title="Active backend mode">
            {modeLabel}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          {links.github && (
            <a href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub">
              <Github size={17} />
            </a>
          )}
          {links.linkedin && (
            <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <Linkedin size={17} />
            </a>
          )}
          {links.youtube && (
            <a href={links.youtube} target="_blank" rel="noreferrer" aria-label="YouTube">
              <Youtube size={17} />
            </a>
          )}
          {links.instagram && (
            <a href={links.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
              <Instagram size={17} />
            </a>
          )}
          {links.behance && (
            <a href={links.behance} target="_blank" rel="noreferrer" aria-label="Behance">
              <Globe size={17} />
            </a>
          )}
          <Link to="/admin" className="tag-pill">
            Admin CMS
          </Link>
          <a href="#nexus-hero" className="tag-pill" aria-label="Return to Orbital Core">
            <ArrowUp size={13} /> Core
          </a>
        </div>
      </div>
    </footer>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Linkedin, Youtube, Instagram, ArrowUp } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function Footer() {
  const { data, dataMode } = usePortfolio();
  const { profile } = data;
  const links = profile.social_links || {};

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
        <div>
          <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            {profile.park_title || 'SREEHARI LAND'}
          </strong>
          <span style={{ marginLeft: '0.75rem' }}>
            © {new Date().getFullYear()} {profile.full_name}. Crafted with React, R3F &amp; Supabase.
          </span>
          <span
            className="tag-pill"
            style={{ marginLeft: '0.75rem', fontSize: '0.72rem' }}
            title="Active persistence mode"
          >
            {dataMode === 'supabase' ? 'Connected to Supabase' : 'Showcase Demo Store'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {links.github && (
            <a href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub">
              <Github size={18} />
            </a>
          )}
          {links.linkedin && (
            <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <Linkedin size={18} />
            </a>
          )}
          {links.youtube && (
            <a href={links.youtube} target="_blank" rel="noreferrer" aria-label="YouTube">
              <Youtube size={18} />
            </a>
          )}
          {links.instagram && (
            <a href={links.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
              <Instagram size={18} />
            </a>
          )}
          <Link to="/admin" className="tag-pill">
            CMS Login
          </Link>
          <a href="#park" className="tag-pill" aria-label="Back to top">
            <ArrowUp size={14} /> Top
          </a>
        </div>
      </div>
    </footer>
  );
}

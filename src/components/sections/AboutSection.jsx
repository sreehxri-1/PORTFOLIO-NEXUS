import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Mail, Compass } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

function getInitials(name) {
  const parts = String(name || 'SREEHARI J P')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'SJ').slice(0, 2).toUpperCase();
}

export default function AboutSection() {
  const { data } = usePortfolio();
  const { profile, skills } = data;
  const initials = getInitials(profile.full_name);
  const resolvedAvatar = profile.avatar_url || `${import.meta.env.BASE_URL}sreehari-profile.jpg`;
  const focusTags = Array.from(new Set((skills || []).map((s) => s.category).filter(Boolean)));

  return (
    <section id="about" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Compass size={13} /> 00 // Identity Anchor
          </span>
          <h2 className="section-title">
            About <span>{profile.full_name}</span>
          </h2>
          {profile.availability && <p className="section-lead">{profile.availability}</p>}
        </div>

        <div className="about-grid">
          <motion.article
            className="glass-card about-bio-card"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
          >
            <div className="about-profile-row">
              <div className="avatar-frame" aria-hidden={!resolvedAvatar}>
                {resolvedAvatar ? (
                  <img src={resolvedAvatar} alt={profile.full_name} />
                ) : (
                  initials
                )}
              </div>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
                  {profile.full_name}
                </h3>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.85rem',
                    marginTop: '0.35rem',
                    color: 'var(--text-secondary)',
                    fontSize: '0.88rem',
                  }}
                >
                  {profile.location && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={14} color="#38bdf8" /> {profile.location}
                    </span>
                  )}
                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Mail size={14} color="#22d3ee" /> {profile.email}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.02rem', lineHeight: 1.75 }}>
              {profile.bio}
            </p>

            {focusTags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {focusTags.map((tag) => (
                  <span key={tag} className="tag-pill">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </motion.article>

          <div className="highlights-grid">
            {(profile.highlights || []).map((item, idx) => (
              <motion.div
                key={`${item.label}-${idx}`}
                className="glass-card highlight-tile"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: idx * 0.05 }}
              >
                <span className="highlight-label">{item.label}</span>
                <span className="highlight-value">{item.value}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

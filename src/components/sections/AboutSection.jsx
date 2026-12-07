import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Mail, Sparkles } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function AboutSection() {
  const { data } = usePortfolio();
  const { profile } = data;
  const initials = (profile.full_name || 'S').slice(0, 2).toUpperCase();

  return (
    <section id="about" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Sparkles size={13} /> Pavilion 01 • Grand Gateway
          </span>
          <h2 className="section-title">
            About <em>{profile.full_name}</em>
          </h2>
          <p className="section-lead">{profile.headline}</p>
        </div>

        <div className="about-grid">
          <motion.article
            className="glass-card about-bio-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
          >
            <div className="about-profile-row">
              <div className="avatar-frame" aria-hidden={!profile.avatar_url}>
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.full_name} />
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
                      <MapPin size={14} color="#f4b942" /> {profile.location}
                    </span>
                  )}
                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Mail size={14} color="#38d9f5" /> {profile.email}
                    </a>
                  )}
                </div>
              </div>
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1.02rem', lineHeight: 1.75 }}>
              {profile.bio}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
              <span className="tag-pill">Full-Stack Software Architecture</span>
              <span className="tag-pill">Interactive 3D Web Design</span>
              <span className="tag-pill">Vocal Music &amp; Production</span>
              <span className="tag-pill">Filmmaking &amp; Visual Identity</span>
            </div>
          </motion.article>

          <div className="highlights-grid">
            {(profile.highlights || []).map((item, idx) => (
              <motion.div
                key={`${item.label}-${idx}`}
                className="glass-card highlight-tile"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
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

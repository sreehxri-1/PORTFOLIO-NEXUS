import React from 'react';
import { motion } from 'framer-motion';
import { Award, ExternalLink } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function CertificatesSection() {
  const { data } = usePortfolio();

  return (
    <section id="certificates" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Award size={13} /> 03 // Achievements — Verified Credentials
          </span>
          <h2 className="section-title">
            Certificates &amp; <span>Recognition</span>
          </h2>
          <p className="section-lead">
            Verified technical certifications, engineering distinctions, and filmmaking honors.
          </p>
        </div>

        <div className="cert-grid">
          {data.certificates.map((cert, idx) => (
            <motion.article
              key={cert.id}
              className="glass-card cert-card"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <span className="tag-pill" style={{ color: 'var(--accent-cyan-bright)' }}>
                  {cert.category}
                </span>
                <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                  {cert.issue_date}
                </span>
              </div>

              <h3 style={{ margin: '0.2rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>
                {cert.title}
              </h3>

              <div style={{ color: 'var(--accent-cyan)', fontSize: '0.88rem', fontWeight: 600 }}>
                {cert.issuer}
              </div>

              {cert.description && (
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {cert.description}
                </p>
              )}

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: '0.6rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {cert.credential_id && (
                  <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                    ID: {cert.credential_id}
                  </span>
                )}
                {cert.credential_url && (
                  <a
                    href={cert.credential_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary"
                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                  >
                    Verify <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, ExternalLink } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { ARCHIVE_CATEGORIES } from '../../data/portfolioData';

function normalizeArchiveCategory(raw) {
  const value = String(raw || '').toLowerCase();
  if (value.includes('conference')) return 'Conferences';
  if (value.includes('award') || value.includes('honor')) return 'Awards';
  if (value.includes('industrial') || value.includes('visit') || value.includes('training')) {
    return 'Industrial Visits & Training';
  }
  return 'Certificates';
}

export default function CertificatesSection() {
  const { data } = usePortfolio();
  const [selectedArchive, setSelectedArchive] = useState('All');

  const records = useMemo(() => data.certificates || [], [data.certificates]);

  const filtered = useMemo(() => {
    if (selectedArchive === 'All') return records;
    return records.filter((item) => normalizeArchiveCategory(item.category) === selectedArchive);
  }, [records, selectedArchive]);

  return (
    <section id="certificates" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Award size={13} /> 03 // Achievements &amp; Archive — Verified Records
          </span>
          <h2 className="section-title">
            Achievements &amp; <span>Archive</span>
          </h2>
          <p className="section-lead">
            Certificates, awards, conferences including Cocoon Conference 2026, and industrial
            visits &amp; training records.
          </p>
        </div>

        <div className="filter-pills" role="tablist" aria-label="Filter archive records by category">
          {ARCHIVE_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={selectedArchive === category}
              className={`filter-pill ${selectedArchive === category ? 'active' : ''}`}
              onClick={() => setSelectedArchive(category)}
            >
              {category}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="glass-card" style={{ padding: '1.75rem', color: 'var(--text-secondary)' }}>
            No entries added under <strong>{selectedArchive}</strong> yet. Use the Admin CMS to add
            verified records when available.
          </div>
        ) : (
          <div className="cert-grid">
            {filtered.map((cert, idx) => (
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
                    {normalizeArchiveCategory(cert.category)}
                  </span>
                  {cert.issue_date && (
                    <span style={{ fontSize: '0.8rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                      {cert.issue_date}
                    </span>
                  )}
                </div>

                <h3 style={{ margin: '0.2rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.12rem' }}>
                  {cert.title}
                </h3>

                {cert.issuer && (
                  <div style={{ color: 'var(--accent-cyan)', fontSize: '0.88rem', fontWeight: 600 }}>
                    {cert.issuer}
                  </div>
                )}

                {cert.description && (
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {cert.description}
                  </p>
                )}

                {(cert.credential_id || cert.credential_url) && (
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
                )}
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

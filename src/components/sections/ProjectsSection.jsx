import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, Github, Layers, X, ArrowUpRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function ProjectsSection() {
  const { data } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeCaseStudy, setActiveCaseStudy] = useState(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.projects.map((p) => p.category)));
    return ['All', ...unique];
  }, [data.projects]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return data.projects;
    return data.projects.filter((p) => p.category === selectedCategory);
  }, [data.projects, selectedCategory]);

  return (
    <section id="projects" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Layers size={13} /> 01 // Tech Lab — Systems &amp; Case Studies
          </span>
          <h2 className="section-title">
            Selected <span>Engineering</span>
          </h2>
          <p className="section-lead">
            Full-stack web development field work, Python utilities, and applied software projects.
          </p>
        </div>

        <div className="filter-pills" role="tablist" aria-label="Filter projects by category">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="projects-grid">
          {filtered.map((project, idx) => (
            <motion.article
              key={project.id}
              className="glass-card project-card"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
            >
              <div className="project-thumb">
                {project.thumbnail_url ? (
                  <img src={project.thumbnail_url} alt={project.title} loading="lazy" />
                ) : (
                  <div className="project-thumb-placeholder" aria-hidden="true">
                    <Layers size={42} strokeWidth={1.3} />
                  </div>
                )}
                <div className="project-thumb-overlay">
                  {project.attraction_name && (
                    <span className="tag-pill" style={{ background: 'rgba(3,5,10,0.84)' }}>
                      {project.attraction_name}
                    </span>
                  )}
                  <span
                    className="tag-pill"
                    style={{
                      background: 'rgba(37, 99, 235, 0.22)',
                      borderColor: 'rgba(56, 189, 248, 0.4)',
                      color: '#38bdf8',
                    }}
                  >
                    {project.category}
                  </span>
                </div>
              </div>

              <div className="project-body">
                <div>
                  <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
                    {project.title}
                  </h3>
                  <p style={{ margin: '0.35rem 0 0', color: 'var(--accent-cyan-bright)', fontSize: '0.88rem' }}>
                    {project.tagline}
                  </p>
                </div>

                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {project.summary}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {(project.tech_stack || []).map((tech) => (
                    <span key={tech} className="tag-pill">
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="project-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.55rem 1rem', fontSize: '0.84rem' }}
                    onClick={() => setActiveCaseStudy(project)}
                  >
                    Case Study <ArrowUpRight size={15} />
                  </button>

                  {project.live_url && (
                    <a
                      href={project.live_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: '0.55rem 0.9rem', fontSize: '0.84rem' }}
                    >
                      <ExternalLink size={14} /> Live
                    </a>
                  )}
                  {project.repo_url && (
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary"
                      style={{ padding: '0.55rem 0.9rem', fontSize: '0.84rem' }}
                    >
                      <Github size={14} /> Code
                    </a>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {activeCaseStudy && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
          onClick={() => setActiveCaseStudy(null)}
        >
          <div className="glass-card modal-panel" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
              }}
            >
              <div>
                <span className="section-kicker">{activeCaseStudy.category}</span>
                <h3
                  id="case-study-title"
                  style={{ margin: '0.7rem 0 0.25rem', fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}
                >
                  {activeCaseStudy.title}
                </h3>
                <p style={{ margin: 0, color: 'var(--accent-cyan-bright)' }}>{activeCaseStudy.tagline}</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.5rem' }}
                onClick={() => setActiveCaseStudy(null)}
                aria-label="Close case study"
              >
                <X size={18} />
              </button>
            </div>

            {activeCaseStudy.thumbnail_url && (
              <img
                src={activeCaseStudy.thumbnail_url}
                alt={activeCaseStudy.title}
                style={{
                  width: '100%',
                  maxHeight: '280px',
                  objectFit: 'cover',
                  borderRadius: '14px',
                  marginTop: '1.25rem',
                }}
              />
            )}

            <div style={{ display: 'grid', gap: '1.1rem', marginTop: '1.35rem' }}>
              <div>
                <h4 style={{ margin: '0 0 0.35rem', color: 'var(--accent-cyan)' }}>Overview</h4>
                <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{activeCaseStudy.summary}</p>
              </div>

              {activeCaseStudy.problem_statement && (
                <div>
                  <h4 style={{ margin: '0 0 0.35rem', color: 'var(--accent-cyan-bright)' }}>
                    Problem Statement
                  </h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                    {activeCaseStudy.problem_statement}
                  </p>
                </div>
              )}

              {activeCaseStudy.architecture_notes && (
                <div>
                  <h4 style={{ margin: '0 0 0.35rem', color: 'var(--accent-blue-bright)' }}>
                    System Architecture
                  </h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                    {activeCaseStudy.architecture_notes}
                  </p>
                </div>
              )}

              {activeCaseStudy.outcome_metrics && (
                <div>
                  <h4 style={{ margin: '0 0 0.35rem', color: 'var(--accent-emerald)' }}>
                    Impact &amp; Metrics
                  </h4>
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
                    {activeCaseStudy.outcome_metrics}
                  </p>
                </div>
              )}

              {Array.isArray(activeCaseStudy.gallery_urls) && activeCaseStudy.gallery_urls.length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 0.5rem' }}>Gallery</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                    {activeCaseStudy.gallery_urls.map((url, gIdx) => (
                      <img
                        key={`${url}-${gIdx}`}
                        src={url}
                        alt={`${activeCaseStudy.title} gallery ${gIdx + 1}`}
                        style={{ width: '100%', height: '130px', objectFit: 'cover', borderRadius: '10px' }}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 style={{ margin: '0 0 0.5rem' }}>Technology Stack</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {(activeCaseStudy.tech_stack || []).map((t) => (
                    <span key={t} className="tag-pill">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import React from 'react';
import { motion } from 'framer-motion';
import { GraduationCap, Briefcase, Clock } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

function formatRange(start, end) {
  return [start, end].map((v) => String(v || '').trim()).filter(Boolean).join(' — ');
}

export default function EducationExperienceSection() {
  const { data } = usePortfolio();

  return (
    <section id="education" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Clock size={13} /> 03 // Achievements — Academic &amp; Internship Trajectory
          </span>
          <h2 className="section-title">
            Education &amp; <span>Experience</span>
          </h2>
          <p className="section-lead">
            Academic qualifications in Computer Technology and Computer Applications alongside
            applied Data Science &amp; Machine Learning internship experience.
          </p>
        </div>

        <div className="two-col-grid">
          {/* Education Column */}
          <div>
            <h3
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                fontFamily: 'var(--font-display)',
                marginBottom: '1.15rem',
              }}
            >
              <GraduationCap size={20} color="#38bdf8" /> Education
            </h3>

            <div className="timeline-stack">
              {data.education.map((edu, idx) => {
                const period = formatRange(edu.start_year, edu.end_year);
                return (
                  <motion.article
                    key={edu.id}
                    className="glass-card timeline-card"
                    initial={{ opacity: 0, x: -14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.07 }}
                  >
                    <div className="timeline-top">
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.08rem', fontFamily: 'var(--font-display)' }}>
                          {edu.degree}
                        </h4>
                        <div style={{ color: 'var(--accent-cyan-bright)', fontWeight: 600, fontSize: '0.92rem' }}>
                          {edu.institution}
                        </div>
                        {(edu.field_of_study || edu.location) && (
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: '0.2rem' }}>
                            {[edu.field_of_study, edu.location].filter(Boolean).join(' • ')}
                          </div>
                        )}
                      </div>
                      {period && <span className="timeline-period">{period}</span>}
                    </div>

                    {edu.grade && (
                      <div style={{ marginTop: '0.65rem' }}>
                        <span className="tag-pill">Grade: {edu.grade}</span>
                      </div>
                    )}

                    {Array.isArray(edu.highlights) && edu.highlights.length > 0 && (
                      <ul className="bullet-list">
                        {edu.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </motion.article>
                );
              })}
            </div>
          </div>

          {/* Internship & Experience Column */}
          <div id="experience" style={{ scrollMarginTop: '92px' }}>
            <h3
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                fontFamily: 'var(--font-display)',
                marginBottom: '1.15rem',
              }}
            >
              <Briefcase size={20} color="#22d3ee" /> Internships &amp; Experience
            </h3>

            <div className="timeline-stack">
              {data.experiences.map((exp, idx) => {
                const period = formatRange(exp.start_date, exp.end_date);
                return (
                  <motion.article
                    key={exp.id}
                    className="glass-card timeline-card"
                    style={{ borderLeftColor: 'var(--accent-cyan)' }}
                    initial={{ opacity: 0, x: 14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.07 }}
                  >
                    <div className="timeline-top">
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.08rem', fontFamily: 'var(--font-display)' }}>
                          {exp.role}
                        </h4>
                        <div style={{ color: 'var(--accent-cyan)', fontWeight: 600, fontSize: '0.92rem' }}>
                          {[exp.company, exp.employment_type].filter(Boolean).join(' • ')}
                        </div>
                        {exp.location && (
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem', marginTop: '0.15rem' }}>
                            {exp.location}
                          </div>
                        )}
                      </div>
                      {period && <span className="timeline-period">{period}</span>}
                    </div>

                    {exp.summary && (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.93rem', margin: '0.75rem 0 0' }}>
                        {exp.summary}
                      </p>
                    )}

                    {Array.isArray(exp.achievements) && exp.achievements.length > 0 && (
                      <ul className="bullet-list">
                        {exp.achievements.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    )}

                    {Array.isArray(exp.tech_used) && exp.tech_used.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.9rem' }}>
                        {exp.tech_used.map((tech) => (
                          <span key={tech} className="tag-pill">
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

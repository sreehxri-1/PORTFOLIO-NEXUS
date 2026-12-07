import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function SkillsSection() {
  const { data } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.skills.map((s) => s.category).filter(Boolean)));
    return ['All', ...unique];
  }, [data.skills]);

  const visibleSkills = useMemo(() => {
    if (selectedCategory === 'All') return data.skills;
    return data.skills.filter((s) => s.category === selectedCategory);
  }, [data.skills, selectedCategory]);

  return (
    <section id="skills" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Cpu size={13} /> 01 // Tech Lab — Capabilities
          </span>
          <h2 className="section-title">
            Technical &amp; Creative <span>Capabilities</span>
          </h2>
          <p className="section-lead">
            Core technical stack, Python &amp; machine learning foundations, and creative production
            disciplines.
          </p>
        </div>

        <div className="filter-pills" role="tablist" aria-label="Filter skills by category">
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

        <div className="skills-grid">
          {visibleSkills.map((skill, idx) => {
            const numericProficiency =
              skill.proficiency !== null &&
              skill.proficiency !== undefined &&
              skill.proficiency !== '' &&
              Number.isFinite(Number(skill.proficiency))
                ? Number(skill.proficiency)
                : 0;
            const showBar = numericProficiency > 0;

            return (
              <motion.div
                key={skill.id}
                className="glass-card skill-card"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.03 }}
              >
                <div className="skill-row">
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem' }}>
                    {skill.name}
                  </strong>
                  {showBar && (
                    <span
                      style={{
                        color: 'var(--accent-cyan-bright)',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 600,
                        fontSize: '0.84rem',
                      }}
                    >
                      {numericProficiency}%
                    </span>
                  )}
                </div>

                {showBar && (
                  <div className="skill-bar-track" aria-hidden="true">
                    <motion.div
                      className="skill-bar-fill"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${numericProficiency}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                )}

                <div className="skill-row" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  <span>{skill.category}</span>
                  {skill.years_experience && <span>{skill.years_experience}</span>}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

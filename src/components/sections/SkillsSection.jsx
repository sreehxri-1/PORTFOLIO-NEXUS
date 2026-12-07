import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

export default function SkillsSection() {
  const { data } = usePortfolio();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(data.skills.map((s) => s.category)));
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
            <Cpu size={13} /> 01 // Tech Lab — Engineering Stack
          </span>
          <h2 className="section-title">
            Technical <span>Capabilities</span>
          </h2>
          <p className="section-lead">
            Full-stack software engineering, 3D WebGL graphics, cloud infrastructure, and creative
            production pipelines.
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
          {visibleSkills.map((skill, idx) => (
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
                <span
                  style={{
                    color: 'var(--accent-cyan-bright)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600,
                    fontSize: '0.84rem',
                  }}
                >
                  {skill.proficiency}%
                </span>
              </div>

              <div className="skill-bar-track" aria-hidden="true">
                <motion.div
                  className="skill-bar-fill"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${skill.proficiency}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>

              <div className="skill-row" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <span>{skill.category}</span>
                <span>{skill.years_experience}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

import React, { useState } from 'react';
import { Download, Send, FileText, CheckCircle2, Ticket } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

function buildFallbackResumeHtml(data) {
  const { profile, education, experiences, skills, projects, certificates } = data;
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${profile.full_name} — Resume</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #111827; max-width: 820px; margin: 40px auto; padding: 0 24px; line-height: 1.5; }
  h1 { margin: 0 0 4px; font-size: 28px; }
  h2 { border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; margin-top: 24px; font-size: 16px; text-transform: uppercase; letter-spacing: 0.06em; }
  .meta { color: #4b5563; font-size: 14px; margin-bottom: 14px; }
  .item { margin-bottom: 12px; }
  .row { display: flex; justify-content: space-between; font-weight: 600; }
  ul { margin: 4px 0 0 18px; }
</style>
</head>
<body>
  <h1>${profile.full_name}</h1>
  <div class="meta">${profile.headline} • ${profile.location} • ${profile.email}</div>
  <p>${profile.bio}</p>

  <h2>Experience</h2>
  ${experiences
    .map(
      (e) => `<div class="item">
      <div class="row"><span>${e.role} — ${e.company}</span><span>${e.start_date} – ${e.end_date}</span></div>
      <p style="margin:4px 0;">${e.summary}</p>
      <ul>${(e.achievements || []).map((a) => `<li>${a}</li>`).join('')}</ul>
    </div>`
    )
    .join('')}

  <h2>Projects</h2>
  ${projects
    .map(
      (p) => `<div class="item">
      <div class="row"><span>${p.title}</span><span>${p.category}</span></div>
      <p style="margin:4px 0;">${p.summary} ${p.outcome_metrics || ''}</p>
    </div>`
    )
    .join('')}

  <h2>Education</h2>
  ${education
    .map(
      (ed) => `<div class="item">
      <div class="row"><span>${ed.degree} — ${ed.institution}</span><span>${ed.start_year} – ${ed.end_year}</span></div>
      <div>${ed.grade || ''}</div>
    </div>`
    )
    .join('')}

  <h2>Technical Skills</h2>
  <p>${skills.map((s) => s.name).join(' • ')}</p>

  <h2>Certificates & Achievements</h2>
  <ul>${certificates.map((c) => `<li><strong>${c.title}</strong> — ${c.issuer} (${c.issue_date})</li>`).join('')}</ul>
</body>
</html>`;
}

export default function ConnectSection() {
  const { data, sendContact } = usePortfolio();
  const { profile } = data;

  const [form, setForm] = useState({
    name: '',
    email: '',
    inquiry_type: 'Software Engineering Role',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDownloadResume = () => {
    if (profile.resume_url) {
      const link = document.createElement('a');
      link.href = profile.resume_url;
      link.download = profile.resume_filename || 'Sreehari_Resume.pdf';
      link.target = '_blank';
      link.rel = 'noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // Fallback: generate clean downloadable resume HTML / print-to-PDF view
    const html = buildFallbackResumeHtml(data);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank', 'noopener');
    if (!win) {
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(profile.full_name || 'Sreehari').replace(/\s+/g, '_')}_Resume.html`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setErrorMsg('Please complete your name, email, and message.');
      return;
    }

    setSubmitting(true);
    try {
      await sendContact(form);
      setSubmitted(true);
      setForm({
        name: '',
        email: '',
        inquiry_type: 'Software Engineering Role',
        subject: '',
        message: '',
      });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section-block">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Ticket size={13} /> Pavilion 09 • Ticket Booth &amp; Dispatch
          </span>
          <h2 className="section-title">
            Resume &amp; <em>Contact</em>
          </h2>
          <p className="section-lead">
            Grab the latest curriculum vitae or send a direct note for engineering roles, freelance
            productions, and collaborations.
          </p>
        </div>

        <div className="connect-grid">
          {/* 12. Resume Download Card */}
          <div id="resume" className="glass-card resume-card" style={{ scrollMarginTop: '92px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--accent-gold-soft)',
                  color: 'var(--accent-gold)',
                }}
              >
                <FileText size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Curriculum Vitae</h3>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  {profile.resume_filename || 'Sreehari_Resume.pdf'}
                </div>
              </div>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Includes full engineering background, full-stack architecture case studies, academic
              credentials, and creative production highlights.
            </p>

            <div
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <strong>Status:</strong>{' '}
                {profile.resume_url
                  ? 'Custom PDF synced via Supabase Storage'
                  : 'Dynamic Resume Preview (Upload custom PDF in Admin CMS)'}
              </div>
              {profile.resume_updated_at && (
                <div style={{ marginTop: '0.25rem', color: 'var(--text-muted)' }}>
                  Updated: {new Date(profile.resume_updated_at).toLocaleDateString()}
                </div>
              )}
            </div>

            <button type="button" className="btn btn-primary" onClick={handleDownloadResume}>
              <Download size={16} /> Download / Print Resume
            </button>
          </div>

          {/* 13. Contact Form */}
          <div className="glass-card contact-card">
            <h3 style={{ margin: '0 0 0.35rem', fontFamily: 'var(--font-display)' }}>
              Send a Direct Dispatch
            </h3>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Messages are stored directly in PostgreSQL and visible in the Admin CMS inbox.
            </p>

            {submitted && (
              <div
                role="status"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  padding: '0.85rem 1rem',
                  borderRadius: '12px',
                  background: 'rgba(52, 211, 153, 0.14)',
                  border: '1px solid rgba(52, 211, 153, 0.4)',
                  color: '#6ee7b7',
                  marginBottom: '1rem',
                }}
              >
                <CheckCircle2 size={18} />
                <span>Thank you! Your message has arrived at SREEHARI LAND.</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                style={{
                  padding: '0.8rem 1rem',
                  borderRadius: '12px',
                  background: 'rgba(255, 92, 138, 0.14)',
                  border: '1px solid rgba(255, 92, 138, 0.4)',
                  color: '#ff9ebb',
                  marginBottom: '1rem',
                  fontSize: '0.9rem',
                }}
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="form-grid">
              <div className="field">
                <label htmlFor="contact-name">Your Name</label>
                <input
                  id="contact-name"
                  className="input"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Mercer"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-email">Email Address</label>
                <input
                  id="contact-email"
                  className="input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="alex@company.com"
                />
              </div>

              <div className="field">
                <label htmlFor="contact-type">Inquiry Type</label>
                <select
                  id="contact-type"
                  className="select"
                  value={form.inquiry_type}
                  onChange={(e) => setForm({ ...form, inquiry_type: e.target.value })}
                >
                  <option>Software Engineering Role</option>
                  <option>3D Web / Creative Tech</option>
                  <option>Filmmaking / Video Editing</option>
                  <option>Music / Vocal Collaboration</option>
                  <option>Graphic Design</option>
                  <option>General</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  className="input"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Project or opportunity"
                />
              </div>

              <div className="field full">
                <label htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  className="textarea"
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Tell me about your team, timeline, or creative vision..."
                />
              </div>

              <div className="field full">
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <Send size={16} /> {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

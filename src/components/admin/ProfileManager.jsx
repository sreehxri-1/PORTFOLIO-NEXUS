import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';

export default function ProfileManager({ profile, onSave }) {
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const socials = form.social_links || {};
  const highlights = Array.isArray(form.highlights) ? form.highlights : [];

  const updateHighlight = (index, key, value) => {
    const next = highlights.map((item, idx) =>
      idx === index ? { ...item, [key]: value } : item
    );
    setForm({ ...form, highlights: next });
  };

  const addHighlight = () => {
    setForm({
      ...form,
      highlights: [...highlights, { label: 'New Metric', value: 'Value' }],
    });
  };

  const removeHighlight = (index) => {
    setForm({
      ...form,
      highlights: highlights.filter((_, idx) => idx !== index),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatus('');
    try {
      await onSave(form);
      setStatus('Profile updated successfully.');
    } catch (err) {
      setStatus(`Failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>
          Profile &amp; Universe Identity
        </h2>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Manage hero headlines, About Me bio, availability badge, avatar, social links, and
          highlight metrics.
        </p>
      </div>

      {status && (
        <div className="tag-pill" style={{ color: 'var(--accent-emerald)', width: 'fit-content' }}>
          {status}
        </div>
      )}

      <div className="glass-card form-grid" style={{ padding: '1.5rem' }}>
        <div className="field">
          <label htmlFor="prof-name">Full Name</label>
          <input
            id="prof-name"
            className="input"
            value={form.full_name || ''}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-park">Universe Brand Label</label>
          <input
            id="prof-park"
            className="input"
            value={form.park_title || ''}
            onChange={(e) => setForm({ ...form, park_title: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="prof-headline">Main Hero Headline</label>
          <input
            id="prof-headline"
            className="input"
            value={form.headline || ''}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="prof-subheadline">Hero Tagline</label>
          <input
            id="prof-subheadline"
            className="input"
            value={form.subheadline || ''}
            onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="prof-hero-intro">Hero Introduction Line</label>
          <input
            id="prof-hero-intro"
            className="input"
            value={form.hero_intro || ''}
            onChange={(e) => setForm({ ...form, hero_intro: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="prof-bio">About Me Bio</label>
          <textarea
            id="prof-bio"
            className="textarea"
            value={form.bio || ''}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-loc">Location</label>
          <input
            id="prof-loc"
            className="input"
            value={form.location || ''}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-email">Contact Email</label>
          <input
            id="prof-email"
            className="input"
            type="email"
            value={form.email || ''}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-avail">Availability Status</label>
          <input
            id="prof-avail"
            className="input"
            value={form.availability || ''}
            onChange={(e) => setForm({ ...form, availability: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-avatar">Profile Avatar Image URL</label>
          <input
            id="prof-avatar"
            className="input"
            placeholder="Paste URL from Media Storage (e.g. /sreehari-profile.jpg)"
            value={form.avatar_url || ''}
            onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-orbit-avatar">3D Orbit Core Image URL (Separate Photo)</label>
          <input
            id="prof-orbit-avatar"
            className="input"
            placeholder="Paste separate photo URL for the 3D Orbit Core"
            value={form.orbit_avatar_url || ''}
            onChange={(e) => setForm({ ...form, orbit_avatar_url: e.target.value })}
          />
        </div>

        {['github', 'linkedin', 'youtube', 'instagram', 'behance'].map((net) => (
          <div key={net} className="field">
            <label htmlFor={`prof-soc-${net}`} style={{ textTransform: 'capitalize' }}>
              {net} URL
            </label>
            <input
              id={`prof-soc-${net}`}
              className="input"
              value={socials[net] || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  social_links: { ...socials, [net]: e.target.value },
                })
              }
            />
          </div>
        ))}

        {/* Editable Profile Highlights */}
        <div className="field full" style={{ marginTop: '0.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.6rem',
            }}
          >
            <label style={{ margin: 0 }}>About Highlight Tiles</label>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.38rem 0.8rem', fontSize: '0.8rem' }}
              onClick={addHighlight}
            >
              <Plus size={14} /> Add Highlight
            </button>
          </div>

          <div style={{ display: 'grid', gap: '0.65rem' }}>
            {highlights.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr auto',
                  gap: '0.6rem',
                  alignItems: 'center',
                }}
              >
                <input
                  className="input"
                  aria-label={`Highlight ${idx + 1} label`}
                  placeholder="Label (e.g. Core Craft)"
                  value={item.label || ''}
                  onChange={(e) => updateHighlight(idx, 'label', e.target.value)}
                />
                <input
                  className="input"
                  aria-label={`Highlight ${idx + 1} value`}
                  placeholder="Value (e.g. Full-Stack + 3D)"
                  value={item.value || ''}
                  onChange={(e) => updateHighlight(idx, 'value', e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '0.55rem' }}
                  aria-label={`Remove highlight ${idx + 1}`}
                  onClick={() => removeHighlight(idx)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="field full" style={{ marginTop: '0.5rem' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving Profile...' : 'Save Profile'}
          </button>
        </div>
      </div>
    </form>
  );
}

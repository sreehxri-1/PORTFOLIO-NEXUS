import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';

export default function ProfileManager({ profile, onSave }) {
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const socials = form.social_links || {};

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
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Profile &amp; Park Identity</h2>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Manage hero headlines, About Me bio, availability status, avatar, and social links.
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
          <label htmlFor="prof-park">Park Brand Title</label>
          <input
            id="prof-park"
            className="input"
            value={form.park_title || ''}
            onChange={(e) => setForm({ ...form, park_title: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="prof-headline">Headline</label>
          <input
            id="prof-headline"
            className="input"
            value={form.headline || ''}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
          />
        </div>

        <div className="field full">
          <label htmlFor="prof-subheadline">Hero Subheadline</label>
          <input
            id="prof-subheadline"
            className="input"
            value={form.subheadline || ''}
            onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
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
          <label htmlFor="prof-avail">Availability Badge</label>
          <input
            id="prof-avail"
            className="input"
            value={form.availability || ''}
            onChange={(e) => setForm({ ...form, availability: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="prof-avatar">Avatar Image URL</label>
          <input
            id="prof-avatar"
            className="input"
            placeholder="Paste URL from Media Manager"
            value={form.avatar_url || ''}
            onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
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

        <div className="field full">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving Profile...' : 'Save Profile'}
          </button>
        </div>
      </div>
    </form>
  );
}

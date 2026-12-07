import React, { useState } from 'react';
import { Upload, Copy, Trash2, FileText, Check } from 'lucide-react';

export default function MediaResumeManager({
  mode,
  profile,
  assets,
  onUpload,
  onDeleteAsset,
  onUpdateProfile,
}) {
  const [uploading, setUploading] = useState(false);
  const [folder, setFolder] = useState('projects');
  const [copiedId, setCopiedId] = useState(null);
  const [message, setMessage] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage('');
    try {
      if (mode === 'resume') {
        const uploaded = await onUpload(file, {
          bucket: 'portfolio-resumes',
          folder: 'resumes',
          title: file.name,
        });
        await onUpdateProfile({
          ...profile,
          resume_url: uploaded.public_url,
          resume_filename: file.name,
          resume_updated_at: new Date().toISOString(),
        });
        setMessage(`Resume "${file.name}" uploaded and linked to portfolio!`);
      } else {
        await onUpload(file, {
          bucket: 'portfolio-media',
          folder,
          title: file.name,
        });
        setMessage(`Media "${file.name}" uploaded.`);
      }
    } catch (err) {
      setMessage(`Upload error: ${err.message}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleCopy = (asset) => {
    navigator.clipboard?.writeText(asset.public_url);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (mode === 'resume') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Resume Management</h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Upload a PDF resume to Supabase Storage or link an external PDF URL.
          </p>
        </div>

        {message && (
          <div className="tag-pill" style={{ color: 'var(--accent-emerald)', width: 'fit-content' }}>
            {message}
          </div>
        )}

        <div className="glass-card" style={{ padding: '1.5rem', display: 'grid', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <FileText size={24} color="#f4b942" />
            <div>
              <strong>Current File:</strong> {profile.resume_filename || 'Dynamic Fallback Resume'}
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                {profile.resume_url ? 'Hosted in Storage / URL' : 'No custom PDF uploaded yet'}
              </div>
            </div>
          </div>

          <label className="btn btn-primary" style={{ width: 'fit-content' }}>
            <Upload size={16} /> {uploading ? 'Uploading PDF...' : 'Upload New PDF Resume'}
            <input
              type="file"
              accept=".pdf,application/pdf"
              hidden
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Images &amp; Media Storage</h2>
        <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Upload thumbnails, posters, audio tracks, and video reels, then copy their URLs into any
          portfolio entry.
        </p>
      </div>

      {message && (
        <div className="tag-pill" style={{ color: 'var(--accent-cyan)', width: 'fit-content' }}>
          {message}
        </div>
      )}

      <div
        className="glass-card"
        style={{
          padding: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <select
          className="select"
          style={{ width: '180px' }}
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          aria-label="Target media folder"
        >
          <option value="projects">Projects</option>
          <option value="music">Music &amp; Audio</option>
          <option value="film">Video &amp; Film</option>
          <option value="design">Graphic Design</option>
          <option value="profile">Profile / Avatars</option>
        </select>

        <label className="btn btn-primary">
          <Upload size={16} /> {uploading ? 'Uploading...' : 'Upload Media File'}
          <input
            type="file"
            accept="image/*,audio/*,video/*"
            hidden
            disabled={uploading}
            onChange={handleFileUpload}
          />
        </label>
      </div>

      {assets.length === 0 ? (
        <div className="glass-card" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
          No uploaded media assets yet. Upload images, audio, or video files above.
        </div>
      ) : (
        <div className="creative-grid">
          {assets.map((asset) => (
            <div key={asset.id} className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.75rem' }}>
              <div className="media-preview-box" style={{ minHeight: '130px' }}>
                {asset.media_type === 'image' ? (
                  <img src={asset.public_url} alt={asset.title} />
                ) : asset.media_type === 'video' ? (
                  <video src={asset.public_url} controls />
                ) : (
                  <div style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--accent-cyan)' }}>
                    {asset.media_type.toUpperCase()} • {asset.title}
                  </div>
                )}
              </div>

              <div style={{ fontSize: '0.88rem', fontWeight: 600, wordBreak: 'break-all' }}>
                {asset.title}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', flex: 1 }}
                  onClick={() => handleCopy(asset)}
                >
                  {copiedId === asset.id ? <Check size={14} /> : <Copy size={14} />}
                  {copiedId === asset.id ? 'Copied' : 'Copy URL'}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                  onClick={() => onDeleteAsset(asset)}
                  aria-label={`Delete ${asset.title}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

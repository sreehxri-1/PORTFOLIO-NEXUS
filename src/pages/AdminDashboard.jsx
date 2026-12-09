import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Layers,
  Cpu,
  GraduationCap,
  Briefcase,
  Award,
  Sparkles,
  Image,
  FileText,
  Inbox,
  LogOut,
  ArrowLeft,
  RotateCcw,
  Lock,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import ProfileManager from '../components/admin/ProfileManager';
import CollectionManager from '../components/admin/CollectionManager';
import MediaResumeManager from '../components/admin/MediaResumeManager';

const ADMIN_TABS = [
  { id: 'profile', label: 'Profile Info', icon: User },
  { id: 'projects', label: 'Projects', icon: Layers },
  { id: 'skills', label: 'Skills', icon: Cpu },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'experiences', label: 'Experience', icon: Briefcase },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'creative_works', label: 'Creative Works', icon: Sparkles },
  { id: 'media', label: 'Images & Media', icon: Image },
  { id: 'resume', label: 'Resume PDF', icon: FileText },
  { id: 'inbox', label: 'Contact Inbox', icon: Inbox },
];

const SCHEMA_CONFIG = {
  projects: {
    title: 'Projects & Case Studies',
    subtitle: 'Manage flagship engineering builds and architectural case studies.',
    fields: [
      { key: 'title', label: 'Project Title', required: true, full: false },
      { key: 'slug', label: 'Slug', required: true, placeholder: 'my-project-slug' },
      { key: 'category', label: 'Category', defaultValue: 'Full-Stack Web' },
      { key: 'attraction_name', label: 'System / Node Tag', defaultValue: 'Tech Lab' },
      { key: 'tagline', label: 'Tagline', full: true },
      { key: 'summary', label: 'Overview Summary', type: 'textarea', full: true, required: true },
      { key: 'problem_statement', label: 'Problem Statement', type: 'textarea', full: true },
      { key: 'architecture_notes', label: 'Architecture Notes', type: 'textarea', full: true },
      { key: 'outcome_metrics', label: 'Outcome & Metrics', type: 'textarea', full: true },
      { key: 'tech_stack', label: 'Tech Stack (comma separated)', type: 'array', full: true },
      { key: 'thumbnail_url', label: 'Thumbnail URL', full: true },
      { key: 'gallery_urls', label: 'Gallery Image URLs (comma separated)', type: 'array', full: true },
      { key: 'live_url', label: 'Live URL' },
      { key: 'repo_url', label: 'GitHub Repo URL' },
      { key: 'featured', label: 'Featured Project', type: 'boolean', checkboxLabel: 'Show as featured', defaultValue: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ],
  },
  skills: {
    title: 'Capabilities & Skills',
    subtitle: 'Manage technical skills, creative studio crafts, and optional proficiency bars.',
    fields: [
      { key: 'name', label: 'Skill Name', required: true },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        defaultValue: 'Software & Web',
        options: [
          { value: 'Software & Web', label: 'Software & Web' },
          { value: 'Programming & Data', label: 'Programming & Data' },
          { value: 'Backend & Cloud', label: 'Backend & Cloud' },
          { value: 'Creative Studio', label: 'Creative Studio' },
        ],
      },
      { key: 'proficiency', label: 'Proficiency (1-100)', type: 'number', min: 1, max: 100, defaultValue: 85 },
      { key: 'years_experience', label: 'Notes / Duration (Optional)', placeholder: 'Optional' },
      { key: 'featured', label: 'Featured Skill', type: 'boolean', checkboxLabel: 'Highlight skill', defaultValue: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ],
  },
  education: {
    title: 'Education',
    subtitle: 'Degrees, academic institutions, and key highlights.',
    fields: [
      { key: 'institution', label: 'Institution', required: true },
      { key: 'degree', label: 'Degree', required: true },
      { key: 'field_of_study', label: 'Field of Study', full: true },
      { key: 'start_year', label: 'Start Year', required: true },
      { key: 'end_year', label: 'End Year', required: true },
      { key: 'grade', label: 'Grade / CGPA' },
      { key: 'location', label: 'Location' },
      { key: 'highlights', label: 'Highlights (one per line)', type: 'lines', full: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ],
  },
  experiences: {
    title: 'Internships & Experience',
    subtitle: 'Manage internships, studio roles, and engineering experience.',
    fields: [
      { key: 'role', label: 'Role Title', required: true },
      { key: 'company', label: 'Company / Studio', required: true },
      { key: 'employment_type', label: 'Type', defaultValue: 'Internship' },
      { key: 'location', label: 'Location', defaultValue: 'Remote' },
      { key: 'start_date', label: 'Start Date', required: true },
      { key: 'end_date', label: 'End Date', defaultValue: 'Present' },
      { key: 'is_current', label: 'Current Role', type: 'boolean', checkboxLabel: 'Currently working here', defaultValue: false },
      { key: 'summary', label: 'Summary', type: 'textarea', full: true, required: true },
      { key: 'achievements', label: 'Achievements (one per line)', type: 'lines', full: true },
      { key: 'tech_used', label: 'Technologies (comma separated)', type: 'array', full: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ],
  },
  certificates: {
    title: 'Achievements & Archive',
    subtitle: 'Manage certificates, awards, conferences (e.g. Cocoon Conference 2026), and industrial visits & training.',
    fields: [
      { key: 'title', label: 'Title', required: true, full: true },
      { key: 'issuer', label: 'Issuer / Organization', required: true },
      { key: 'issue_date', label: 'Year / Date', required: true },
      {
        key: 'category',
        label: 'Archive Category',
        type: 'select',
        defaultValue: 'Certificates',
        options: [
          { value: 'Certificates', label: 'Certificates' },
          { value: 'Awards', label: 'Awards' },
          { value: 'Conferences', label: 'Conferences' },
          { value: 'Industrial Visits & Training', label: 'Industrial Visits & Training' },
        ],
      },
      { key: 'credential_id', label: 'Credential / Reference ID' },
      {
        key: 'verification_status',
        label: 'Visibility Status',
        type: 'select',
        defaultValue: 'Verified',
        options: [
          { value: 'Verified', label: 'Verified (Publicly Visible)' },
          { value: 'Pending', label: 'Pending (Admin Only)' },
          { value: 'Rejected', label: 'Rejected (Admin Only)' },
        ],
      },
      { key: 'credential_url', label: 'Verification URL', full: true },
      { key: 'badge_url', label: 'Badge Image URL', full: true },
      { key: 'description', label: 'Description', type: 'textarea', full: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ],
  },
  creative_works: {
    title: 'Creative Studio Works',
    subtitle: 'Manage Music Composition & Songwriting, Singing & Chenda Performance (add Chenda/Singing in subtitle or tags), Video Editing & Filmmaking, and Graphic Design.',
    fields: [
      {
        key: 'discipline',
        label: 'Discipline',
        type: 'select',
        defaultValue: 'music',
        options: [
          { value: 'music', label: 'Music Composition, Songwriting, Singing & Chenda' },
          { value: 'film', label: 'Video Editing & Filmmaking' },
          { value: 'design', label: 'Graphic Design & Creative Projects' },
        ],
      },
      { key: 'title', label: 'Work Title', required: true },
      { key: 'subtitle', label: 'Section / Context (e.g. Singing & Chenda Performance)' },
      { key: 'role', label: 'Your Role' },
      { key: 'year', label: 'Year', defaultValue: '2026' },
      { key: 'duration_or_format', label: 'Duration or Format' },
      { key: 'description', label: 'Description', type: 'textarea', full: true, required: true },
      { key: 'media_url', label: 'Media File URL (MP3/MP4/Image)', full: true },
      { key: 'thumbnail_url', label: 'Cover / Thumbnail URL', full: true },
      { key: 'external_url', label: 'External Link (YouTube/Behance/Spotify)', full: true },
      { key: 'tools_or_tags', label: 'Tools & Tags (comma separated)', type: 'array', full: true },
      { key: 'featured', label: 'Featured Work', type: 'boolean', checkboxLabel: 'Show as featured', defaultValue: true },
      { key: 'sort_order', label: 'Sort Order', type: 'number', defaultValue: 1 },
    ],
  },
};

export default function AdminDashboard() {
  const {
    data,
    dataMode,
    isSupabaseConfigured,
    isLocalDev,
    isAuthenticated,
    signInAdmin,
    signOutAdmin,
    updateProfile,
    saveRecord,
    removeRecord,
    publishPendingCertificates,
    uploadAsset,
    removeAsset,
    setMessageStatus,
    restoreLocalPortfolio,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState('profile');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [publishingCerts, setPublishingCerts] = useState(false);

  const pendingCertCount = (data.certificates || []).filter(
    (c) => (c.verification_status || 'Pending') === 'Pending'
  ).length;

  const handlePublishAllCerts = async () => {
    setPublishingCerts(true);
    try {
      await publishPendingCertificates();
    } finally {
      setPublishingCerts(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      await signInAdmin(email, password);
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    } finally {
      setSigningIn(false);
    }
  };

  if (!isAuthenticated) {
    const productionUnconfigured = !isSupabaseConfigured && !isLocalDev;

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: '1.5rem',
        }}
      >
        <div className="glass-card" style={{ width: 'min(100%, 440px)', padding: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
            <Lock size={22} color="#38bdf8" />
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
              NEXUS // ADMIN CMS
            </h1>
          </div>

          {productionUnconfigured ? (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div
                role="alert"
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  background: 'rgba(244,63,94,0.14)',
                  border: '1px solid rgba(244,63,94,0.4)',
                  color: '#fecdd3',
                  fontSize: '0.9rem',
                }}
              >
                Production admin authentication requires Supabase Auth (`VITE_SUPABASE_URL` and
                `VITE_SUPABASE_ANON_KEY`). Local demo login is disabled in production builds.
              </div>
              <Link to="/" className="btn btn-secondary">
                <ArrowLeft size={16} /> Back to NEXUS Universe
              </Link>
            </div>
          ) : (
            <>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: 0 }}>
                {isSupabaseConfigured
                  ? 'Sign in with your Supabase Auth administrator email and password.'
                  : 'Local Development Mode: sign in with username "admin" and password "1717" (disabled in production).'}
              </p>

              {authError && (
                <div
                  role="alert"
                  style={{
                    padding: '0.75rem',
                    borderRadius: '10px',
                    background: 'rgba(244,63,94,0.14)',
                    border: '1px solid rgba(244,63,94,0.4)',
                    color: '#fecdd3',
                    marginBottom: '1rem',
                    fontSize: '0.88rem',
                  }}
                >
                  {authError}
                </div>
              )}

              <form onSubmit={handleLogin} style={{ display: 'grid', gap: '0.95rem' }}>
                <div className="field">
                  <label htmlFor="admin-email">
                    {isSupabaseConfigured ? 'Admin Email' : 'Local Dev Username'}
                  </label>
                  <input
                    id="admin-email"
                    className="input"
                    type={isSupabaseConfigured ? 'email' : 'text'}
                    autoComplete={isSupabaseConfigured ? 'email' : 'username'}
                    placeholder={isSupabaseConfigured ? 'Enter administrator email' : 'admin'}
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="admin-password">Password</label>
                  <input
                    id="admin-password"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={signingIn}>
                  {signingIn ? 'Authenticating...' : 'Sign In to CMS'}
                </button>

                <Link to="/" className="btn btn-secondary">
                  <ArrowLeft size={16} /> Back to NEXUS Universe
                </Link>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div style={{ padding: '0.5rem 0.6rem 1rem', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--accent-cyan-bright)' }}>
            NEXUS // CMS
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Mode: {dataMode === 'supabase' ? 'Supabase Auth & DB' : 'Local Portfolio Store'}
          </div>
        </div>

        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`admin-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={17} />
              <span>{tab.label}</span>
            </button>
          );
        })}

        <div style={{ marginTop: 'auto', display: 'grid', gap: '0.5rem', paddingTop: '1rem' }}>
          {dataMode === 'local' && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ fontSize: '0.82rem' }}
              onClick={restoreLocalPortfolio}
            >
              <RotateCcw size={14} /> Reset Local Portfolio Data
            </button>
          )}
          <Link to="/" className="btn btn-secondary" style={{ fontSize: '0.82rem' }}>
            <ArrowLeft size={14} /> View Live NEXUS
          </Link>
          <button
            type="button"
            className="btn btn-danger"
            style={{ fontSize: '0.82rem' }}
            onClick={signOutAdmin}
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {activeTab === 'profile' && (
          <ProfileManager profile={data.profile} onSave={updateProfile} />
        )}

        {SCHEMA_CONFIG[activeTab] && (
          <CollectionManager
            title={SCHEMA_CONFIG[activeTab].title}
            subtitle={SCHEMA_CONFIG[activeTab].subtitle}
            table={activeTab}
            items={data[activeTab] || []}
            fields={SCHEMA_CONFIG[activeTab].fields}
            onSave={saveRecord}
            onDelete={removeRecord}
            headerBanner={
              activeTab === 'certificates' && pendingCertCount > 0 ? (
                <div
                  className="glass-card"
                  style={{
                    padding: '1rem 1.25rem',
                    borderColor: 'rgba(56, 189, 248, 0.45)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--accent-cyan-bright)' }}>
                      {pendingCertCount} pending {pendingCertCount === 1 ? 'entry' : 'entries'}
                    </strong>{' '}
                    currently hidden from public visitors. Publish them to make them visible to everyone.
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: '0.48rem 1rem', fontSize: '0.82rem' }}
                    disabled={publishingCerts}
                    onClick={handlePublishAllCerts}
                  >
                    {publishingCerts ? 'Publishing...' : 'Publish All Pending to Public'}
                  </button>
                </div>
              ) : null
            }
            renderRowAction={
              activeTab === 'certificates'
                ? (item) =>
                    (item.verification_status || 'Pending') !== 'Verified' ? (
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}
                        onClick={() => saveRecord('certificates', { ...item, verification_status: 'Verified' })}
                      >
                        Make Public
                      </button>
                    ) : null
                : undefined
            }
            renderSubtitle={
              activeTab === 'certificates'
                ? (item) =>
                    [item.category, item.issuer, item.verification_status || 'Pending']
                      .filter(Boolean)
                      .join(' • ')
                : undefined
            }
          />
        )}

        {(activeTab === 'media' || activeTab === 'resume') && (
          <MediaResumeManager
            mode={activeTab}
            profile={data.profile}
            assets={data.media_assets || []}
            onUpload={uploadAsset}
            onDeleteAsset={removeAsset}
            onUpdateProfile={updateProfile}
          />
        )}

        {activeTab === 'inbox' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>Contact Inbox</h2>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Visitor dispatches submitted via the Connection contact form.
              </p>
            </div>

            {(data.contact_messages || []).length === 0 ? (
              <div className="glass-card" style={{ padding: '2rem', color: 'var(--text-muted)' }}>
                No messages received yet.
              </div>
            ) : (
              data.contact_messages.map((msg) => (
                <div key={msg.id} className="glass-card" style={{ padding: '1.35rem', display: 'grid', gap: '0.65rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <strong>{msg.name}</strong> ({msg.email}) •{' '}
                      <span style={{ color: 'var(--accent-gold)' }}>{msg.inquiry_type}</span>
                    </div>
                    <span className="tag-pill">{msg.status}</span>
                  </div>
                  {msg.subject && <div style={{ fontWeight: 600 }}>{msg.subject}</div>}
                  <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{msg.message}</p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                      onClick={() => setMessageStatus(msg.id, msg.status === 'read' ? 'archived' : 'read')}
                    >
                      Mark {msg.status === 'read' ? 'Archived' : 'Read'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Music, Drum, Film, Palette, Play, Pause, ExternalLink, X, Volume2 } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { CREATIVE_DISCIPLINE_SECTIONS } from '../../data/portfolioData';

function isPerformanceWork(item) {
  const haystack = [
    item.discipline,
    item.subtitle,
    item.role,
    item.title,
    ...(Array.isArray(item.tools_or_tags) ? item.tools_or_tags : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return (
    item.discipline === 'performance' ||
    (item.discipline === 'music' && /\b(chenda|singing|vocal|performance)\b/i.test(haystack))
  );
}

function MusicOrPerformanceCard({ item, isPlaying, onTogglePlay, showAudioDeck = true }) {
  const metaParts = [item.year, item.duration_or_format].filter(Boolean);

  return (
    <article className="glass-card creative-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div>
          {metaParts.length > 0 && (
            <span className="tag-pill" style={{ color: 'var(--accent-cyan-bright)' }}>
              {metaParts.join(' • ')}
            </span>
          )}
          <h3 style={{ margin: '0.6rem 0 0.2rem', fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
            {item.title}
          </h3>
          {(item.role || item.subtitle) && (
            <div style={{ color: 'var(--accent-cyan)', fontSize: '0.86rem' }}>
              {item.role || item.subtitle}
            </div>
          )}
        </div>
        {item.media_url && (
          <button
            type="button"
            className={`btn ${isPlaying ? 'btn-primary' : 'btn-accent'}`}
            style={{ padding: '0.6rem 0.9rem' }}
            onClick={() => onTogglePlay(item)}
            aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}
      </div>

      {showAudioDeck && (
        <div className="audio-deck">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Volume2 size={14} />
              {item.media_url ? 'Audio Stream Ready' : 'Upload audio file in Admin CMS to enable playback'}
            </span>
            <span>{item.media_url ? (isPlaying ? 'Playing' : 'Ready') : 'Pending Media'}</span>
          </div>

          <div className="waveform-bars" aria-hidden="true">
            {[36, 62, 48, 84, 58, 92, 44, 76, 66, 90, 50, 72, 42, 68, 54].map((h, i) => (
              <div
                key={i}
                className="waveform-bar"
                style={{
                  height: isPlaying ? `${Math.max(22, (h + i * 17) % 95)}%` : `${Math.round(h * 0.45)}%`,
                  opacity: isPlaying ? 1 : 0.35,
                }}
              />
            ))}
          </div>
        </div>
      )}

      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
        {item.description}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: 'auto' }}>
        {(item.tools_or_tags || []).map((tag) => (
          <span key={tag} className="tag-pill">
            {tag}
          </span>
        ))}
        {item.external_url && (
          <a
            href={item.external_url}
            target="_blank"
            rel="noreferrer"
            className="tag-pill"
            style={{ color: 'var(--accent-cyan-bright)' }}
          >
            Open Link <ExternalLink size={12} />
          </a>
        )}
      </div>
    </article>
  );
}

export default function CreativeSections() {
  const { data } = usePortfolio();
  const [playingTrackId, setPlayingTrackId] = useState(null);
  const [lightboxItem, setLightboxItem] = useState(null);
  const audioRef = useRef(null);

  const allCreative = data.creative_works || [];
  const performanceWorks = allCreative.filter(isPerformanceWork);
  const compositionWorks = allCreative.filter((w) => w.discipline === 'music' && !isPerformanceWork(w));
  const filmWorks = allCreative.filter((w) => w.discipline === 'film');
  const designWorks = allCreative.filter((w) => w.discipline === 'design');

  const sectionMeta = Object.fromEntries(CREATIVE_DISCIPLINE_SECTIONS.map((s) => [s.key, s]));

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  const handleTogglePlay = (track) => {
    if (!track.media_url) return;

    if (playingTrackId === track.id) {
      stopAllAudio();
      setPlayingTrackId(null);
      return;
    }

    stopAllAudio();
    setPlayingTrackId(track.id);

    const audio = new Audio(track.media_url);
    audio.onended = () => setPlayingTrackId(null);
    audio.play().catch(() => setPlayingTrackId(null));
    audioRef.current = audio;
  };

  return (
    <div id="creative">
      {/* 1. Music Composition & Songwriting */}
      <section id={sectionMeta.composition.id} className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">
              <Music size={13} /> {sectionMeta.composition.kicker}
            </span>
            <h2 className="section-title">
              {sectionMeta.composition.title} <span>{sectionMeta.composition.accent}</span>
            </h2>
            <p className="section-lead">{sectionMeta.composition.lead}</p>
          </div>

          <div className="creative-grid">
            {compositionWorks.map((item) => (
              <MusicOrPerformanceCard
                key={item.id}
                item={item}
                isPlaying={playingTrackId === item.id}
                onTogglePlay={handleTogglePlay}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 2. Singing & Chenda Performance */}
      <section id={sectionMeta.performance.id} className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">
              <Drum size={13} /> {sectionMeta.performance.kicker}
            </span>
            <h2 className="section-title">
              {sectionMeta.performance.title} <span>{sectionMeta.performance.accent}</span>
            </h2>
            <p className="section-lead">{sectionMeta.performance.lead}</p>
          </div>

          <div className="creative-grid">
            {performanceWorks.map((item) => (
              <MusicOrPerformanceCard
                key={item.id}
                item={item}
                isPlaying={playingTrackId === item.id}
                onTogglePlay={handleTogglePlay}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3. Video Editing & Filmmaking */}
      <section id={sectionMeta.film.id} className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">
              <Film size={13} /> {sectionMeta.film.kicker}
            </span>
            <h2 className="section-title">
              {sectionMeta.film.title} <span>{sectionMeta.film.accent}</span>
            </h2>
            <p className="section-lead">{sectionMeta.film.lead}</p>
          </div>

          <div className="creative-grid">
            {filmWorks.map((item, idx) => (
              <motion.article
                key={item.id}
                className="glass-card creative-card"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <div className="media-preview-box">
                  {item.media_url ? (
                    <video
                      src={item.media_url}
                      controls
                      preload="metadata"
                      poster={item.thumbnail_url || undefined}
                    />
                  ) : item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt={item.title} loading="lazy" />
                  ) : (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>
                      <Film size={30} color="#38bdf8" style={{ margin: '0 auto 0.5rem' }} />
                      <div style={{ fontSize: '0.82rem' }}>
                        {item.duration_or_format || 'Upload video or thumbnail in Admin CMS'}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  {(item.role || item.year) && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--accent-cyan-bright)', fontWeight: 600 }}>
                      {[item.role, item.year].filter(Boolean).join(' • ')}
                    </span>
                  )}
                  <h3 style={{ margin: '0.25rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                    {item.title}
                  </h3>
                </div>

                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {item.description}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: 'auto' }}>
                  {(item.tools_or_tags || []).map((tag) => (
                    <span key={tag} className="tag-pill">
                      {tag}
                    </span>
                  ))}
                  {item.external_url && (
                    <a
                      href={item.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="tag-pill"
                      style={{ color: 'var(--accent-cyan-bright)' }}
                    >
                      Watch Film <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Graphic Design & Creative Projects */}
      <section id={sectionMeta.design.id} className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker">
              <Palette size={13} /> {sectionMeta.design.kicker}
            </span>
            <h2 className="section-title">
              {sectionMeta.design.title} <span>{sectionMeta.design.accent}</span>
            </h2>
            <p className="section-lead">{sectionMeta.design.lead}</p>
          </div>

          <div className="creative-grid">
            {designWorks.map((item, idx) => (
              <motion.article
                key={item.id}
                className="glass-card creative-card"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <div
                  className="media-preview-box"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setLightboxItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setLightboxItem(item);
                  }}
                >
                  {item.thumbnail_url || item.media_url ? (
                    <img src={item.thumbnail_url || item.media_url} alt={item.title} loading="lazy" />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '165px',
                        background:
                          'linear-gradient(135deg, rgba(37,99,235,0.2), rgba(6,11,22,0.9), rgba(34,211,238,0.16))',
                        display: 'grid',
                        placeItems: 'center',
                        padding: '1rem',
                        textAlign: 'center',
                      }}
                    >
                      <div>
                        <Palette size={26} color="#38bdf8" style={{ margin: '0 auto 0.45rem' }} />
                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                          {item.subtitle || item.title}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  {(item.duration_or_format || item.subtitle || item.year) && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--accent-cyan-bright)', fontWeight: 600 }}>
                      {[item.duration_or_format || item.subtitle, item.year].filter(Boolean).join(' • ')}
                    </span>
                  )}
                  <h3 style={{ margin: '0.25rem 0 0', fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                    {item.title}
                  </h3>
                </div>

                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                  {item.description}
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: 'auto' }}>
                  {(item.tools_or_tags || []).map((tag) => (
                    <span key={tag} className="tag-pill">
                      {tag}
                    </span>
                  ))}
                  <button
                    type="button"
                    className="tag-pill"
                    style={{ cursor: 'pointer', color: 'var(--accent-cyan-bright)' }}
                    onClick={() => setLightboxItem(item)}
                  >
                    Inspect Work
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {lightboxItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
        >
          <div className="glass-card modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)' }}>{lightboxItem.title}</h3>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '0.45rem' }}
                onClick={() => setLightboxItem(null)}
                aria-label="Close preview"
              >
                <X size={18} />
              </button>
            </div>
            {(lightboxItem.media_url || lightboxItem.thumbnail_url) && (
              <img
                src={lightboxItem.media_url || lightboxItem.thumbnail_url}
                alt={lightboxItem.title}
                style={{ width: '100%', borderRadius: '14px', marginTop: '1rem' }}
              />
            )}
            <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>
              {lightboxItem.description}
            </p>
            {lightboxItem.external_url && (
              <a
                href={lightboxItem.external_url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
              >
                Open Full Showcase <ExternalLink size={15} />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

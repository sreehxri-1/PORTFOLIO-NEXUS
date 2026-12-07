import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Music, Film, Palette, Play, Pause, ExternalLink, X, Volume2 } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

function MusicTrackDeck({ item, isPlaying, onTogglePlay }) {
  return (
    <article className="glass-card creative-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div>
          <span className="tag-pill" style={{ color: 'var(--accent-emerald)' }}>
            {item.year || 'Release'} • {item.duration_or_format || 'Audio'}
          </span>
          <h3 style={{ margin: '0.6rem 0 0.2rem', fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
            {item.title}
          </h3>
          <div style={{ color: 'var(--accent-gold)', fontSize: '0.86rem' }}>{item.role || item.subtitle}</div>
        </div>
        <button
          type="button"
          className={`btn ${isPlaying ? 'btn-primary' : 'btn-accent'}`}
          style={{ padding: '0.6rem 0.9rem' }}
          onClick={() => onTogglePlay(item)}
          aria-label={isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>
      </div>

      <div className="audio-deck">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Volume2 size={14} />
            {item.media_url ? 'Studio Audio Stream' : 'Ambient Synth Preview (Upload MP3 in Admin CMS)'}
          </span>
          <span>{isPlaying ? 'Playing' : 'Ready'}</span>
        </div>

        <div className="waveform-bars" aria-hidden="true">
          {[36, 62, 48, 84, 58, 92, 44, 76, 66, 90, 50, 72, 42, 68, 54].map((h, i) => (
            <div
              key={i}
              className="waveform-bar"
              style={{
                height: isPlaying ? `${Math.max(22, ((h + (i * 17)) % 95))}%` : `${Math.round(h * 0.45)}%`,
                opacity: isPlaying ? 1 : 0.45,
              }}
            />
          ))}
        </div>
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
            style={{ color: 'var(--accent-cyan)' }}
          >
            Listen <ExternalLink size={12} />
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
  const synthTimerRef = useRef(null);
  const audioCtxRef = useRef(null);

  const musicWorks = data.creative_works.filter((w) => w.discipline === 'music');
  const filmWorks = data.creative_works.filter((w) => w.discipline === 'film');
  const designWorks = data.creative_works.filter((w) => w.discipline === 'design');

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (synthTimerRef.current) {
      clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  const handleTogglePlay = (track) => {
    if (playingTrackId === track.id) {
      stopAllAudio();
      setPlayingTrackId(null);
      return;
    }

    stopAllAudio();
    setPlayingTrackId(track.id);

    if (track.media_url) {
      const audio = new Audio(track.media_url);
      audio.onended = () => setPlayingTrackId(null);
      audio.play().catch(() => setPlayingTrackId(null));
      audioRef.current = audio;
    } else if (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      // Gentle harmonic arpeggio preview when no MP3 has been uploaded yet
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const notes = [261.63, 329.63, 392.0, 493.88, 523.25, 392.0];
      let step = 0;

      const playNote = () => {
        if (!audioCtxRef.current) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = notes[step % notes.length];
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.7);
        step += 1;
      };

      playNote();
      synthTimerRef.current = setInterval(playNote, 680);
    }
  };

  return (
    <div id="creative">
      {/* 8. Music & Singing Portfolio */}
      <section id="music" className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker" style={{ color: '#34d399', borderColor: 'rgba(52,211,153,0.3)', background: 'rgba(52,211,153,0.12)' }}>
              <Music size={13} /> Pavilion 05 • Starlight Amphitheater
            </span>
            <h2 className="section-title">
              Music &amp; <em>Singing</em>
            </h2>
            <p className="section-lead">
              Vocal performances, acoustic arrangements, and harmonic soundscapes crafted for stage
              and studio.
            </p>
          </div>

          <div className="creative-grid">
            {musicWorks.map((item) => (
              <MusicTrackDeck
                key={item.id}
                item={item}
                isPlaying={playingTrackId === item.id}
                onTogglePlay={handleTogglePlay}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 9. Video Editing & Filmmaking */}
      <section id="film" className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker" style={{ color: '#ff5c8a', borderColor: 'rgba(255,92,138,0.32)', background: 'rgba(255,92,138,0.12)' }}>
              <Film size={13} /> Pavilion 06 • Cinema Carousel
            </span>
            <h2 className="section-title">
              Video Editing &amp; <em>Filmmaking</em>
            </h2>
            <p className="section-lead">
              Narrative short films, commercial launch reels, color grading workflows, and rhythmic
              sound-led cuts.
            </p>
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
                    <video src={item.media_url} controls preload="metadata" poster={item.thumbnail_url || undefined} />
                  ) : item.thumbnail_url ? (
                    <img src={item.thumbnail_url} alt={item.title} loading="lazy" />
                  ) : (
                    <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--text-muted)' }}>
                      <Film size={32} color="#ff5c8a" style={{ margin: '0 auto 0.5rem' }} />
                      <div style={{ fontSize: '0.82rem' }}>{item.duration_or_format || '4K Master Reel'}</div>
                    </div>
                  )}
                </div>

                <div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--accent-rose)', fontWeight: 600 }}>
                    {item.role} • {item.year}
                  </span>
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
                      style={{ color: 'var(--accent-cyan)' }}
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

      {/* 10. Graphic Design Portfolio */}
      <section id="design" className="section-block">
        <div className="container">
          <div className="section-header">
            <span className="section-kicker" style={{ color: '#a78bfa', borderColor: 'rgba(167,139,250,0.34)', background: 'rgba(167,139,250,0.12)' }}>
              <Palette size={13} /> Pavilion 07 • Poster &amp; Print Arcade
            </span>
            <h2 className="section-title">
              Graphic <em>Design</em>
            </h2>
            <p className="section-lead">
              Brand identity systems, typography experiments, editorial layouts, and poster art.
            </p>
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
                          'linear-gradient(135deg, rgba(167,139,250,0.22), rgba(244,185,66,0.2), rgba(56,217,245,0.18))',
                        display: 'grid',
                        placeItems: 'center',
                        padding: '1rem',
                        textAlign: 'center',
                      }}
                    >
                      <div>
                        <Palette size={28} color="#a78bfa" style={{ margin: '0 auto 0.45rem' }} />
                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                          {item.subtitle || item.title}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--accent-violet)', fontWeight: 600 }}>
                    {item.duration_or_format || item.subtitle} • {item.year}
                  </span>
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
                    style={{ cursor: 'pointer', color: 'var(--accent-gold)' }}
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

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export default function CinematicLoader({ onComplete, parkTitle = 'SREEHARI LAND' }) {
  const [progress, setProgress] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const phases = [
    'Illuminating the Grand Gateway...',
    'Calibrating the Skywheel Observatory...',
    'Tuning Starlight Amphitheater acoustics...',
    'Opening Park Gates...',
  ];

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      const t = setTimeout(() => {
        setDismissed(true);
        onComplete?.();
      }, 350);
      return () => clearTimeout(t);
    }

    const start = performance.now();
    const duration = 1750;
    let frameId;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      setPhaseIndex(Math.min(phases.length - 1, Math.floor((pct / 100) * phases.length)));

      if (pct < 100) {
        frameId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setDismissed(true);
          onComplete?.();
        }, 280);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [onComplete]);

  const handleSkip = () => {
    setDismissed(true);
    onComplete?.();
  };

  return (
    <AnimatePresence>
      {!dismissed && (
        <motion.div
          className="loader-overlay"
          role="status"
          aria-live="polite"
          aria-label="Loading SREEHARI LAND"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="loader-stage">
            <motion.div
              className="loader-crest"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="loader-wheel-ring" />
              <Sparkles size={34} color="#f4b942" />
            </motion.div>

            <div>
              <motion.h1
                className="loader-title"
                initial={{ y: 14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.12, duration: 0.55 }}
              >
                {parkTitle}
              </motion.h1>
              <p className="loader-subtitle">{phases[phaseIndex]}</p>
            </div>

            <div className="loader-track" aria-hidden="true">
              <motion.div
                className="loader-fill"
                style={{ width: `${progress}%` }}
                transition={{ ease: 'linear' }}
              />
            </div>

            <div className="loader-meta">
              <span>Architectural Portfolio Experience</span>
              <span>{progress}%</span>
            </div>

            <button type="button" className="btn btn-secondary" onClick={handleSkip}>
              Enter Park Immediately
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

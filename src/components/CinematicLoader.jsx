import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CALIBRATION_PHASES = [
  'Initializing NEXUS spatial environment...',
  'Aligning orbital geometry & lighting rigs...',
  'Synchronizing engineering & creative modules...',
  'Universe ready.',
];

export default function CinematicLoader({ onComplete, brandTitle = 'NEXUS' }) {
  const [progress, setProgress] = useState(0);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      const timer = setTimeout(() => {
        setDismissed(true);
        onComplete?.();
      }, 280);
      return () => clearTimeout(timer);
    }

    const start = performance.now();
    const duration = 1650;
    let frameId;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      setPhaseIndex(
        Math.min(CALIBRATION_PHASES.length - 1, Math.floor((pct / 100) * CALIBRATION_PHASES.length))
      );

      if (pct < 100) {
        frameId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setDismissed(true);
          onComplete?.();
        }, 260);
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
          aria-label="Loading SREEHARI LAND NEXUS"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="loader-stage">
            <motion.div
              className="loader-reticle"
              initial={{ scale: 0.88, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45 }}
            >
              <div className="loader-ring-outer" />
              <div className="loader-ring-inner" />
              <div className="loader-core-dot" />
            </motion.div>

            <div>
              <div className="loader-eyebrow">SREEHARI LAND</div>
              <motion.h1
                className="loader-title"
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.5 }}
              >
                {brandTitle}
              </motion.h1>
              <p className="loader-subtitle">{CALIBRATION_PHASES[phaseIndex]}</p>
            </div>

            <div className="loader-track" aria-hidden="true">
              <div className="loader-fill" style={{ width: `${progress}%` }} />
            </div>

            <div className="loader-meta">
              <span>DIGITAL UNIVERSE // V2.0</span>
              <span>{progress}%</span>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.55rem 1.2rem', fontSize: '0.8rem' }}
              onClick={handleSkip}
            >
              Skip Sequence
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

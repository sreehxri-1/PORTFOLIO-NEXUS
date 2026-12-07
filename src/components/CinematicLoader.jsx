import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TOTAL_DURATION_MS = 62000; // 1 minute 2 seconds full cinematic sequence
const IMPACT_T = 0.73; // ~45.2s: starship strikes the NEXUS Orbit ring

function formatClock(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function getActInfo(t, identityName, brandTitle, portfolioTitle) {
  if (t < 0.18) {
    return {
      key: 'act-1',
      code: 'CHAPTER 01 // DEPARTURE',
      title: 'DEEP SPACE LAUNCH',
      caption: `Initializing starship telemetry for ${identityName}...`,
    };
  }
  if (t < 0.37) {
    return {
      key: 'act-2',
      code: 'CHAPTER 02 // HYPERSPACE',
      title: 'WARP TRANSIT',
      caption: 'Crossing Engineering, Data Science & Creative Dimensions...',
    };
  }
  if (t < 0.55) {
    return {
      key: 'act-3',
      code: 'CHAPTER 03 // ASTEROID BELT',
      title: 'EVASIVE NAVIGATION',
      caption: 'Pulse cannons engaged — clearing orbital debris field...',
    };
  }
  if (t < IMPACT_T) {
    return {
      key: 'act-4',
      code: 'CHAPTER 04 // APPROACH',
      title: 'TARGET: NEXUS ORBIT',
      caption: `Locking onto ${brandTitle} Orbital Core — preparing breach burn...`,
    };
  }
  return {
    key: 'act-5',
    code: 'CHAPTER 05 // IMPACT',
    title: portfolioTitle,
    caption: `${identityName} × ${brandTitle} — Orbit Synchronized.`,
  };
}

export default function CinematicLoader({
  onComplete,
  identityName = 'SREEHARI J P',
  brandTitle = 'NEXUS',
  portfolioTitle = "SREEHARI'S PORTFOLIO",
  tagline = 'BEYOND THE ORDINARY.',
}) {
  const [progress, setProgress] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [act, setAct] = useState(() => getActInfo(0, identityName, brandTitle, portfolioTitle));
  const [impacted, setImpacted] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const canvasRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const startedDismissRef = useRef(false);
  const exitedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const triggerDismiss = () => {
      if (startedDismissRef.current) return;
      startedDismissRef.current = true;
      setDismissed(true);
    };

    if (prefersReduced) {
      setImpacted(true);
      setProgress(100);
      setElapsedMs(TOTAL_DURATION_MS);
      setAct(getActInfo(0.9, identityName, brandTitle, portfolioTitle));
      const timer = setTimeout(triggerDismiss, 500);
      return () => clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    const stars = Array.from({ length: 220 }, (_, i) => ({
      x: Math.sin(i * 78.233) * 1.15,
      y: Math.cos(i * 45.164) * 1.15,
      z: ((i * 17.3) % 100) / 100 + 0.04,
      size: (i % 3) * 0.75 + 0.85,
      hue: i % 4 === 0 ? '#67e8f9' : i % 7 === 0 ? '#93c5fd' : '#e2e8f0',
    }));

    const beltAsteroids = Array.from({ length: 14 }, (_, i) => ({
      xNorm: 0.25 + ((i * 0.13) % 0.72),
      yNorm: 0.14 + ((i * 0.29) % 0.72),
      r: 12 + (i % 4) * 6,
      rot: i * 0.9,
      vRot: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 3) * 0.3),
      vx: -95 - (i % 4) * 28,
      shatteredAt: null,
    }));

    const sparks = [];
    const bolts = [];
    const trail = [];
    let didTriggerImpact = false;
    let lastActKey = '';
    let lastClockSec = -1;
    let lastPct = -1;
    let lastBoltSpawn = 0;
    let frameId;
    let holdTimer;
    const start = performance.now();

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const spawnSparks = (originX, originY, count, maxSpeed, colors) => {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const spd = 65 + Math.random() * maxSpeed;
        sparks.push({
          x: originX,
          y: originY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          decay: 0.38 + Math.random() * 0.55,
          size: 1.4 + Math.random() * 2.8,
          color: colors[i % colors.length],
        });
      }
    };

    const drawSpaceship = (c, x, y, angle, scale, thrustPower) => {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(scale, scale);

      if (thrustPower > 0.05) {
        const flameLen = (26 + Math.random() * 16) * thrustPower;
        const grad = c.createLinearGradient(-16, 0, -16 - flameLen, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#22d3ee');
        grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        c.fillStyle = grad;

        c.beginPath();
        c.moveTo(-15, -6);
        c.lineTo(-16 - flameLen, -3.2);
        c.lineTo(-15, -1);
        c.closePath();
        c.fill();

        c.beginPath();
        c.moveTo(-15, 1);
        c.lineTo(-16 - flameLen, 3.2);
        c.lineTo(-15, 6);
        c.closePath();
        c.fill();
      }

      // Swept outer wings
      c.fillStyle = '#0f2b5c';
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-12, -7);
      c.lineTo(-2, -24);
      c.lineTo(10, -7);
      c.closePath();
      c.fill();
      c.stroke();

      c.beginPath();
      c.moveTo(-12, 7);
      c.lineTo(-2, 24);
      c.lineTo(10, 7);
      c.closePath();
      c.fill();
      c.stroke();

      // Main fuselage
      const hullGrad = c.createLinearGradient(-18, -10, 28, 10);
      hullGrad.addColorStop(0, '#475569');
      hullGrad.addColorStop(0.55, '#f8fafc');
      hullGrad.addColorStop(1, '#38bdf8');
      c.fillStyle = hullGrad;
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(28, 0);
      c.lineTo(-8, -11);
      c.lineTo(-17, -6);
      c.lineTo(-17, 6);
      c.lineTo(-8, 11);
      c.closePath();
      c.fill();
      c.stroke();

      // Canopy
      c.fillStyle = '#22d3ee';
      c.beginPath();
      c.ellipse(7, 0, 7.5, 3, 0, 0, Math.PI * 2);
      c.fill();

      c.restore();
    };

    let prevNow = start;

    const tick = (now) => {
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;
      const elapsed = now - start;
      const t = Math.min(1, elapsed / TOTAL_DURATION_MS);

      const pct = Math.min(100, Math.round(t * 100));
      if (pct !== lastPct) {
        lastPct = pct;
        setProgress(pct);
      }

      const sec = Math.floor(elapsed / 1000);
      if (sec !== lastClockSec) {
        lastClockSec = sec;
        setElapsedMs(elapsed);
      }

      const nextAct = getActInfo(t, identityName, brandTitle, portfolioTitle);
      if (nextAct.key !== lastActKey) {
        lastActKey = nextAct.key;
        setAct(nextAct);
      }

      if (t >= IMPACT_T && !didTriggerImpact) {
        didTriggerImpact = true;
        setImpacted(true);
        if (canvas) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          const W = canvas.width / dpr;
          const H = canvas.height / dpr;
          spawnSparks(W * 0.5, H * 0.45, 160, 480, ['#ffffff', '#22d3ee', '#38bdf8', '#3b82f6']);
        }
      }

      if (canvas && ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = canvas.width / dpr;
        const H = canvas.height / dpr;
        const cx = W * 0.5;
        const cy = H * 0.45;
        const baseOrbitR = Math.min(W, H) * (W < 640 ? 0.26 : 0.23);

        ctx.save();
        ctx.scale(dpr, dpr);

        // Impact camera shake
        let shakeX = 0;
        let shakeY = 0;
        if (t >= IMPACT_T && t < IMPACT_T + 0.055) {
          const k = 1 - (t - IMPACT_T) / 0.055;
          const amp = 18 * k * k;
          shakeX = (Math.random() - 0.5) * amp;
          shakeY = (Math.random() - 0.5) * amp;
        }
        ctx.translate(shakeX, shakeY);

        // Background void + subtle motion-blur veil during hyperspace
        ctx.fillStyle = '#03050a';
        ctx.fillRect(-30, -30, W + 60, H + 60);

        // Deep nebula mood shift across acts
        const nebColor =
          t < 0.37
            ? 'rgba(37, 99, 235, 0.14)'
            : t < 0.55
              ? 'rgba(14, 165, 233, 0.16)'
              : t < IMPACT_T
                ? 'rgba(56, 189, 248, 0.2)'
                : 'rgba(34, 211, 238, 0.28)';
        const nebGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(W, H) * 0.68);
        nebGrad.addColorStop(0, nebColor);
        nebGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.18)');
        nebGrad.addColorStop(1, 'rgba(3, 5, 10, 0)');
        ctx.fillStyle = nebGrad;
        ctx.fillRect(0, 0, W, H);

        // 3D Warp Starfield speed varies by Act!
        const warpSpeed =
          t < 0.18
            ? 0.004 + (t / 0.18) * 0.008
            : t < 0.37
              ? 0.028 // Full hyperspace streaks!
              : t < 0.55
                ? 0.011
                : t < IMPACT_T
                  ? 0.016
                  : 0.0035;

        stars.forEach((star) => {
          const prevZ = star.z;
          star.z -= warpSpeed;
          if (star.z <= 0.03) star.z = 1;

          const sx = cx + (star.x / star.z) * W * 0.44;
          const sy = cy + (star.y / star.z) * H * 0.44;
          const px = cx + (star.x / prevZ) * W * 0.44;
          const py = cy + (star.y / prevZ) * H * 0.44;

          ctx.strokeStyle = star.hue;
          ctx.globalAlpha = Math.min(0.95, (1 - star.z) * 0.95);
          ctx.lineWidth = star.size * (1 - star.z * 0.45);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;

        // Act III (0.37 -> 0.55): Asteroid Field Slalom + Auto Pulse Defense
        if (t >= 0.35 && t < 0.62) {
          const fieldFade =
            t < 0.38 ? (t - 0.35) / 0.03 : t > 0.57 ? Math.max(0, 1 - (t - 0.57) / 0.05) : 1;
          ctx.save();
          ctx.globalAlpha = fieldFade;
          beltAsteroids.forEach((ast, idx) => {
            if (ast.shatteredAt && elapsed - ast.shatteredAt < 1800) return;
            ast.xNorm += (ast.vx / 1000) * dt;
            ast.rot += ast.vRot * dt;
            if (ast.xNorm < -0.08) {
              ast.xNorm = 1.08;
              ast.shatteredAt = null;
            }
            const ax = ast.xNorm * W;
            const ay = ast.yNorm * H;
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ast.rot);
            ctx.beginPath();
            for (let s = 0; s < 7; s += 1) {
              const ang = (s / 7) * Math.PI * 2;
              const rad = ast.r * (s % 2 === 0 ? 1 : 0.76);
              if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
              else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            }
            ctx.closePath();
            ctx.fillStyle = '#1e293b';
            ctx.fill();
            ctx.strokeStyle = idx % 3 === 0 ? '#38bdf8' : '#64748b';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.restore();
          });
          ctx.restore();
        }

        // Compute ship flight choreography across all 62 seconds
        let shipX = W * 0.2;
        let shipY = H * 0.6;
        let shipAngle = 0;
        let shipScale = 1;
        let thrustPower = 0.8;

        if (t < 0.18) {
          // Act I: Dramatic entrance from bottom-left into center-left cruise
          const k = t / 0.18;
          const ease = 1 - Math.pow(1 - k, 2.5);
          shipX = W * (-0.08 + ease * 0.34);
          shipY = H * (0.82 - ease * 0.32);
          shipAngle = -0.34 * (1 - ease * 0.6);
          shipScale = 1.4 - ease * 0.25;
          thrustPower = 0.95;
        } else if (t < 0.37) {
          // Act II: Hyperspace cruise with gentle roll oscillations
          const k = (t - 0.18) / 0.19;
          shipX = W * (0.26 + Math.sin(k * Math.PI * 2) * 0.05);
          shipY = H * (0.5 + Math.sin(k * Math.PI * 3) * 0.08);
          shipAngle = Math.cos(k * Math.PI * 3) * 0.14;
          shipScale = 1.15;
          thrustPower = 1.45;
        } else if (t < 0.55) {
          // Act III: Evasive slalom through asteroid field + defensive pulse bolts
          const k = (t - 0.37) / 0.18;
          shipX = W * (0.24 + k * 0.12);
          shipY = H * (0.48 + Math.sin(k * Math.PI * 4) * 0.18);
          shipAngle = Math.cos(k * Math.PI * 4) * 0.32;
          shipScale = 1.08;
          thrustPower = 1.15;

          if (elapsed - lastBoltSpawn > 480) {
            lastBoltSpawn = elapsed;
            bolts.push({
              x: shipX + 26,
              y: shipY,
              vx: Math.cos(shipAngle) * 760,
              vy: Math.sin(shipAngle) * 760,
              life: 0.9,
            });
          }
        } else if (t < IMPACT_T) {
          // Act IV: NEXUS Orbit emerges ahead and ship dives toward impact ring
          const k = (t - 0.55) / (IMPACT_T - 0.55);
          const ease = k * k;
          const rNow = baseOrbitR * (0.45 + ease * 0.55);
          const impactAng = Math.PI * 0.84;
          const targetX = cx + Math.cos(impactAng) * rNow;
          const targetY = cy + Math.sin(impactAng) * rNow;

          const startX = W * 0.36;
          const startY = H * 0.5;
          const ctrlX = cx - rNow * 1.45;
          const ctrlY = cy + rNow * 0.9;
          const inv = 1 - ease;
          shipX = inv * inv * startX + 2 * inv * ease * ctrlX + ease * ease * targetX;
          shipY = inv * inv * startY + 2 * inv * ease * ctrlY + ease * ease * targetY;

          const tx = 2 * inv * (ctrlX - startX) + 2 * ease * (targetX - ctrlX);
          const ty = 2 * inv * (ctrlY - startY) + 2 * ease * (targetY - ctrlY);
          shipAngle = Math.atan2(ty, tx);
          shipScale = 1.08 - ease * 0.16;
          thrustPower = 1.2 + ease * 0.45;
        } else {
          // Act V & VI: Smooth triumphant orbit around the energized NEXUS core
          const post = (t - IMPACT_T) / (1 - IMPACT_T);
          const orbAng = Math.PI * 0.84 + post * Math.PI * 3.2;
          const orbR = baseOrbitR * 1.05;
          shipX = cx + Math.cos(orbAng) * orbR;
          shipY = cy + Math.sin(orbAng) * orbR;
          shipAngle = orbAng + Math.PI / 2;
          shipScale = 0.92;
          thrustPower = 0.85;
        }

        // Update & draw defensive pulse bolts (Act III)
        for (let i = bolts.length - 1; i >= 0; i -= 1) {
          const b = bolts[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.life -= dt;

          beltAsteroids.forEach((ast) => {
            if (ast.shatteredAt && elapsed - ast.shatteredAt < 1800) return;
            const ax = ast.xNorm * W;
            const ay = ast.yNorm * H;
            if (Math.hypot(b.x - ax, b.y - ay) < ast.r + 14) {
              ast.shatteredAt = elapsed;
              b.life = 0;
              spawnSparks(ax, ay, 18, 220, ['#38bdf8', '#ffffff', '#67e8f9']);
            }
          });

          if (b.life <= 0) {
            bolts.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
          ctx.stroke();
        }

        // Draw NEXUS Orbital Core from Act IV onward (grows cleanly into focus!)
        if (t >= 0.52) {
          const appear = Math.min(1, (t - 0.52) / 0.12);
          const orbitProgress = t < IMPACT_T ? (t - 0.55) / (IMPACT_T - 0.55) : 1;
          const r = baseOrbitR * (t < IMPACT_T ? 0.45 + Math.max(0, orbitProgress) * orbitProgress * 0.55 : 1);

          ctx.save();
          ctx.globalAlpha = appear;

          // Target-lock reticle closing in right before impact (Act IV)
          if (t >= 0.57 && t < IMPACT_T) {
            const lockK = (t - 0.57) / (IMPACT_T - 0.57);
            const retR = r * (1.75 - lockK * 0.62);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-elapsed * 0.0012);
            ctx.strokeStyle = `rgba(34, 211, 238, ${0.35 + lockK * 0.45})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([12, 18]);
            ctx.beginPath();
            ctx.arc(0, 0, retR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Outer dashed ring
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(elapsed * 0.00045);
          ctx.strokeStyle = t >= IMPACT_T ? 'rgba(56, 189, 248, 0.72)' : 'rgba(56, 189, 248, 0.34)';
          ctx.lineWidth = 2;
          ctx.setLineDash([16, 12]);
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Main NEXUS Orbit ring
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-elapsed * 0.00075);
          ctx.strokeStyle = t >= IMPACT_T ? '#22d3ee' : '#38bdf8';
          ctx.lineWidth = t >= IMPACT_T ? 3.5 : 2.2;
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = t >= IMPACT_T ? 26 : 12;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(37, 99, 235, 0.8)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.78, 0.25, Math.PI * 1.35);
          ctx.stroke();
          ctx.restore();

          // Core sphere glow
          const coreGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 0.74);
          coreGlow.addColorStop(0, t >= IMPACT_T ? 'rgba(186, 230, 253, 0.45)' : 'rgba(56, 189, 248, 0.22)');
          coreGlow.addColorStop(0.55, 'rgba(37, 99, 235, 0.12)');
          coreGlow.addColorStop(1, 'rgba(3, 5, 10, 0)');
          ctx.fillStyle = coreGlow;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.74, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }

        // Plasma trajectory trail
        trail.push({ x: shipX, y: shipY });
        if (trail.length > 44) trail.shift();
        for (let i = 1; i < trail.length; i += 1) {
          const a = trail[i - 1];
          const b = trail[i];
          ctx.strokeStyle = `rgba(34, 211, 238, ${(i / trail.length) * 0.55})`;
          ctx.lineWidth = (i / trail.length) * 4.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        // Draw Spaceship
        drawSpaceship(ctx, shipX, shipY, shipAngle, shipScale, thrustPower);

        // Orbit Impact Flash + Expanding Shockwaves
        if (t >= IMPACT_T) {
          const impactAge = (t - IMPACT_T) / 0.14;
          if (impactAge <= 1) {
            if (impactAge < 0.28) {
              const flashAlpha = (1 - impactAge / 0.28) * 0.65;
              ctx.fillStyle = `rgba(186, 230, 253, ${flashAlpha})`;
              ctx.fillRect(0, 0, W, H);
            }
            [1.0, 0.72, 0.48].forEach((mult, idx) => {
              const shockR = baseOrbitR * (0.95 + impactAge * 4.2 * mult);
              ctx.strokeStyle =
                idx === 0
                  ? `rgba(103, 232, 249, ${(1 - impactAge) * 0.92})`
                  : `rgba(59, 130, 246, ${(1 - impactAge) * 0.72})`;
              ctx.lineWidth = (1 - impactAge) * 6.5;
              ctx.beginPath();
              ctx.arc(cx, cy, shockR, 0, Math.PI * 2);
              ctx.stroke();
            });
          }
        }

        // Update & render all sparks (asteroid blasts + orbit impact)
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const s = sparks[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vx *= 0.96;
          s.vy *= 0.96;
          s.life -= s.decay * dt;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.fillStyle = s.color;
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        ctx.restore();
      }

      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        setElapsedMs(TOTAL_DURATION_MS);
        holdTimer = setTimeout(triggerDismiss, 600);
      }
    };

    frameId = requestAnimationFrame(tick);
    const safetyTimer = setTimeout(triggerDismiss, TOTAL_DURATION_MS + 1200);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(safetyTimer);
      if (holdTimer) clearTimeout(holdTimer);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [identityName, brandTitle, portfolioTitle]);

  const handleSkip = () => {
    if (startedDismissRef.current) return;
    startedDismissRef.current = true;
    setDismissed(true);
  };

  const handleExitComplete = () => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    onCompleteRef.current?.();
  };

  return (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {!dismissed && (
        <motion.div
          key="nexus-video-intro"
          className="loader-overlay loader-cinema-root"
          role="status"
          aria-live="polite"
          aria-label={`Playing ${portfolioTitle} cinematic intro`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          <canvas ref={canvasRef} className="loader-cinema-canvas" aria-hidden="true" />

          <div className="loader-letterbox-top" aria-hidden="true" />
          <div className="loader-letterbox-bottom" aria-hidden="true" />

          {/* Pre-impact Chapter Title Cards (Acts I -> IV) & Grand Reveal (Act V -> VI) */}
          <div className="loader-cinema-hud">
            {!impacted ? (
              <motion.div
                key={act.key}
                className="loader-chapter-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="loader-chapter-code">{act.code}</span>
                <h2 className="loader-chapter-title">{act.title}</h2>
                <p className="loader-chapter-caption">{act.caption}</p>
              </motion.div>
            ) : (
              <motion.div
                key="portfolio-impact-title"
                className="loader-impact-block"
                initial={{ opacity: 0, scale: 0.82 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
              >
                <motion.div
                  className="loader-eyebrow"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.6 }}
                >
                  {identityName} × {brandTitle}
                </motion.div>

                <motion.h1
                  className="loader-portfolio-hero"
                  initial={{ opacity: 0, letterSpacing: '0.28em' }}
                  animate={{ opacity: 1, letterSpacing: '0.12em' }}
                  transition={{ delay: 0.35, duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
                >
                  {portfolioTitle}
                </motion.h1>

                <motion.div
                  className="loader-energy-divider"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ delay: 0.7, duration: 0.85 }}
                />

                <motion.div
                  className="loader-tagline-reveal"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0, duration: 0.75 }}
                >
                  {tagline}
                </motion.div>

                <motion.div
                  className="loader-impact-chips"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.6, duration: 0.8 }}
                >
                  <span className="tag-pill">MCA • Rajagiri College</span>
                  <span className="tag-pill">Full-Stack &amp; Data Science</span>
                  <span className="tag-pill">Music • Chenda • Film • Design</span>
                </motion.div>
              </motion.div>
            )}
          </div>

          {/* Bottom Cinema Telemetry, Timecode & Skip */}
          <div className="loader-cinema-footer">
            <div className="loader-telemetry-wrap">
              <div className="loader-meta">
                <span>
                  {act.code} // {act.title}
                </span>
                <span>
                  {formatClock(elapsedMs)} / {formatClock(TOTAL_DURATION_MS)} ({progress}%)
                </span>
              </div>
              <div className="loader-track" aria-hidden="true">
                <div className="loader-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1.15rem', fontSize: '0.78rem' }}
              onClick={handleSkip}
            >
              Skip Intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

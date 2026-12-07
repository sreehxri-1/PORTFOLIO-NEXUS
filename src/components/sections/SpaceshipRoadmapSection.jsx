import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Rocket,
  Play,
  RotateCcw,
  ArrowUpRight,
  Compass,
  GraduationCap,
  Briefcase,
  Layers,
  Award,
  Sparkles,
  Radio,
  Crosshair,
  Trophy,
  Zap,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';

const SITE_SECTORS = [
  {
    id: 'sector-core',
    code: '01',
    title: 'Orbital Portal Core',
    subtitle: '3D Entrance & Command Bridge',
    sectionId: 'nexus-hero',
    category: 'Launch Sector',
    description:
      'Monumental 3D portal core introducing SREEHARI J P // NEXUS with interactive gateway nodes.',
    icon: Compass,
    tags: ['3D Portal', '2D Index'],
  },
  {
    id: 'sector-about',
    code: '02',
    title: 'Identity Anchor',
    subtitle: 'Profile & Highlights',
    sectionId: 'about',
    category: 'Origin Deck',
    description:
      'Academic background across Rajagiri College (MCA) and Coimbatore (B.Sc Computer Technology).',
    icon: Compass,
    tags: ['SREEHARI J P', 'Bio'],
  },
  {
    id: 'sector-tech',
    code: '03',
    title: 'Tech Lab',
    subtitle: 'Projects & Capabilities',
    sectionId: 'tech-lab',
    category: 'Engineering Deck',
    description:
      'Elsysium Academy full-stack field work, Python Email Address Validator, and technical capabilities.',
    icon: Layers,
    tags: ['Full-Stack', 'Python', 'ML'],
  },
  {
    id: 'sector-creative',
    code: '04',
    title: 'Creative Studio',
    subtitle: 'Music, Chenda, Film & Design',
    sectionId: 'creative',
    category: 'Creative Deck',
    description:
      'Four multidisciplinary creative wings spanning composition, singing & Chenda, filmmaking, and design.',
    icon: Sparkles,
    tags: ['Music', 'Chenda', 'Film', 'Design'],
  },
  {
    id: 'sector-achievements',
    code: '05',
    title: 'Achievements & Archive',
    subtitle: 'Education, Internship & Records',
    sectionId: 'achievements',
    category: 'Archive Deck',
    description:
      'Elewayte Solutions Data Science & ML internship, degrees, Cocoon Conference 2026, certificates & awards.',
    icon: Award,
    tags: ['Education', 'Internship', 'Cocoon 2026'],
  },
  {
    id: 'sector-connection',
    code: '06',
    title: 'Connection Relay',
    subtitle: 'Resume & Direct Dispatch',
    sectionId: 'connection',
    category: 'Comms Deck',
    description:
      'Resume download relay and direct PostgreSQL-backed contact dispatch terminal.',
    icon: Radio,
    tags: ['Resume', 'Contact'],
  },
];

const ARENA_W = 1000;
const ARENA_H = 420;

function buildStationPositions(count) {
  const safeCount = Math.max(2, count);
  const yPattern = [0.68, 0.28, 0.72, 0.26, 0.66, 0.34];
  return Array.from({ length: count }, (_, idx) => ({
    x: count === 1 ? ARENA_W * 0.5 : ARENA_W * (0.11 + (idx / (safeCount - 1)) * 0.78),
    y: ARENA_H * yPattern[idx % yPattern.length],
  }));
}

function createInitialGameObjects(stations) {
  const coords = buildStationPositions(stations.length);
  const orbs = [];
  for (let i = 0; i < coords.length - 1; i += 1) {
    const a = coords[i];
    const b = coords[i + 1];
    orbs.push({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2 + (i % 2 === 0 ? -24 : 24),
      collected: false,
      pulse: i * 1.1,
    });
  }

  const asteroids = [
    { x: 260, y: 120, vx: 18, vy: 14, r: 17, rot: 0, vRot: 0.9, active: true },
    { x: 470, y: 315, vx: -22, vy: -15, r: 20, rot: 1.2, vRot: -0.7, active: true },
    { x: 690, y: 115, vx: -16, vy: 20, r: 16, rot: 2.1, vRot: 1.1, active: true },
    { x: 845, y: 295, vx: 15, vy: -18, r: 18, rot: 0.5, vRot: -0.9, active: true },
  ];

  const stars = Array.from({ length: 85 }, (_, i) => ({
    x: ((i * 137.5) % 1000),
    y: ((i * 73.1) % ARENA_H),
    size: (i % 3) * 0.65 + 0.7,
    speed: (i % 3) * 9 + 6,
    alpha: 0.25 + (i % 5) * 0.14,
  }));

  return { coords, orbs, asteroids, stars };
}

export default function SpaceshipRoadmapSection() {
  const { data, navigateToSection, reducedMotion } = usePortfolio();
  const [flightMode, setFlightMode] = useState('milestones'); // 'milestones' | 'site'
  const [activeIndex, setActiveIndex] = useState(0);
  const [visitedIndices, setVisitedIndices] = useState(() => new Set([0]));
  const [score, setScore] = useState(0);
  const [autoPilot, setAutoPilot] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [statusToast, setStatusToast] = useState('Fly with WASD / Arrow Keys or Click-Drag to Dock!');

  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const pointerTargetRef = useRef(null);
  const stateRef = useRef(null);

  const milestoneStations = useMemo(() => {
    const items = [];
    const eduList = [...(data.education || [])].reverse();
    eduList.forEach((ed) => {
      items.push({
        id: `rm-edu-${ed.id}`,
        code: String(items.length + 1).padStart(2, '0'),
        title: ed.degree,
        subtitle: [ed.institution, ed.location].filter(Boolean).join(' • '),
        sectionId: 'education',
        category: 'Education',
        description:
          [ed.field_of_study, ed.grade ? `Grade: ${ed.grade}` : ''].filter(Boolean).join(' • ') ||
          'Academic qualification record.',
        icon: GraduationCap,
        tags: [ed.start_year, ed.end_year].filter(Boolean),
      });
    });

    (data.experiences || []).forEach((exp) => {
      items.push({
        id: `rm-exp-${exp.id}`,
        code: String(items.length + 1).padStart(2, '0'),
        title: exp.role,
        subtitle: [exp.company, exp.employment_type].filter(Boolean).join(' • '),
        sectionId: 'experience',
        category: 'Internship',
        description: exp.summary || 'Applied engineering internship experience.',
        icon: Briefcase,
        tags: Array.isArray(exp.tech_used) ? exp.tech_used.slice(0, 3) : [],
      });
    });

    (data.projects || []).forEach((proj) => {
      items.push({
        id: `rm-proj-${proj.id}`,
        code: String(items.length + 1).padStart(2, '0'),
        title: proj.title,
        subtitle: proj.tagline || proj.category,
        sectionId: 'projects',
        category: 'Project',
        description: proj.summary || 'Software project build.',
        icon: Layers,
        tags: Array.isArray(proj.tech_stack) ? proj.tech_stack.slice(0, 3) : [],
      });
    });

    (data.certificates || []).forEach((cert) => {
      items.push({
        id: `rm-cert-${cert.id}`,
        code: String(items.length + 1).padStart(2, '0'),
        title: cert.title,
        subtitle: [cert.issuer, cert.issue_date].filter(Boolean).join(' • '),
        sectionId: 'certificates',
        category: cert.category || 'Archive',
        description: cert.description || 'Verified archive entry.',
        icon: Award,
        tags: [cert.category, cert.issue_date].filter(Boolean),
      });
    });

    return items.slice(0, 6);
  }, [data.education, data.experiences, data.projects, data.certificates]);

  const stations = flightMode === 'site' ? SITE_SECTORS : milestoneStations;
  const safeIndex = Math.min(activeIndex, Math.max(0, stations.length - 1));
  const activeStation = stations[safeIndex] || SITE_SECTORS[0];

  const resetGame = useCallback(
    (nextStations = stations) => {
      const { coords, orbs, asteroids, stars } = createInitialGameObjects(nextStations);
      const startPt = coords[0] || { x: 110, y: ARENA_H / 2 };
      stateRef.current = {
        ship: {
          x: startPt.x,
          y: startPt.y,
          vx: 0,
          vy: 0,
          angle: 0,
          shieldFlash: 0,
        },
        coords,
        orbs,
        asteroids,
        stars,
        lasers: [],
        particles: [],
        activeIdx: 0,
        visited: new Set([0]),
        fireCooldown: 0,
      };
      pointerTargetRef.current = null;
      setActiveIndex(0);
      setVisitedIndices(new Set([0]));
      setScore(0);
      setAutoPilot(false);
      setStatusToast('Ready! Use WASD / Arrows or Click-Drag to fly through stations.');
    },
    [stations]
  );

  useEffect(() => {
    resetGame(stations);
  }, [flightMode, stations.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const fireLaser = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.fireCooldown > 0) return;
    const speed = 560;
    const { ship } = st;
    st.lasers.push({
      x: ship.x + Math.cos(ship.angle) * 22,
      y: ship.y + Math.sin(ship.angle) * 22,
      vx: Math.cos(ship.angle) * speed + ship.vx * 0.25,
      vy: Math.sin(ship.angle) * speed + ship.vy * 0.25,
      life: 1.1,
    });
    st.fireCooldown = 0.22;
    setGameStarted(true);
  }, []);

  // Keyboard listener scoped cleanly: active when canvas focused or keys pressed inside arena
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!gameStarted) return;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === ' ' || e.code === 'Space') {
        fireLaser();
      }
      keysRef.current[e.key.toLowerCase()] = true;
    };

    const onKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gameStarted, fireLaser]);

  // Main 60fps Canvas Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId;
    let lastTime = performance.now();

    const spawnBurst = (particles, x, y, color, count = 14) => {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 45 + Math.random() * 140;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
          size: 1.8 + Math.random() * 2.2,
        });
      }
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;
      if (!st) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const { ship, coords, orbs, asteroids, stars, lasers, particles } = st;
      st.fireCooldown = Math.max(0, st.fireCooldown - dt);
      ship.shieldFlash = Math.max(0, ship.shieldFlash - dt * 2.4);

      // Determine thrust input (Keyboard, Pointer, or Autopilot)
      let ax = 0;
      let ay = 0;
      const keys = keysRef.current;
      const accel = 580;

      if (keys.w || keys.arrowup) ay -= accel;
      if (keys.s || keys.arrowdown) ay += accel;
      if (keys.a || keys.arrowleft) ax -= accel;
      if (keys.d || keys.arrowright) ax += accel;

      if (ax !== 0 || ay !== 0) {
        pointerTargetRef.current = null;
      } else if (pointerTargetRef.current) {
        const dx = pointerTargetRef.current.x - ship.x;
        const dy = pointerTargetRef.current.y - ship.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
          ax = (dx / dist) * accel * 0.92;
          ay = (dy / dist) * accel * 0.92;
        } else {
          pointerTargetRef.current = null;
        }
      } else if (autoPilot && !reducedMotion && coords.length > 0) {
        const nextGoalIdx = (st.activeIdx + 1) % coords.length;
        const target = coords[nextGoalIdx];
        const dx = target.x - ship.x;
        const dy = target.y - ship.y;
        const dist = Math.hypot(dx, dy) || 1;
        ax = (dx / dist) * accel * 0.72;
        ay = (dy / dist) * accel * 0.72;
      }

      // Apply ship physics + smooth damping
      ship.vx = (ship.vx + ax * dt) * Math.pow(0.08, dt);
      ship.vy = (ship.vy + ay * dt) * Math.pow(0.08, dt);
      const maxSpd = keys.shift ? 390 : 285;
      const curSpd = Math.hypot(ship.vx, ship.vy);
      if (curSpd > maxSpd) {
        ship.vx = (ship.vx / curSpd) * maxSpd;
        ship.vy = (ship.vy / curSpd) * maxSpd;
      }

      ship.x = Math.max(24, Math.min(ARENA_W - 24, ship.x + ship.vx * dt));
      ship.y = Math.max(24, Math.min(ARENA_H - 24, ship.y + ship.vy * dt));

      if (curSpd > 18) {
        const desiredAngle = Math.atan2(ship.vy, ship.vx);
        let diff = desiredAngle - ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.angle += diff * Math.min(1, dt * 11);

        if (!reducedMotion && Math.random() < 0.65) {
          particles.push({
            x: ship.x - Math.cos(ship.angle) * 18,
            y: ship.y - Math.sin(ship.angle) * 18,
            vx: -Math.cos(ship.angle) * 65 + (Math.random() - 0.5) * 28,
            vy: -Math.sin(ship.angle) * 65 + (Math.random() - 0.5) * 28,
            life: 0.25,
            maxLife: 0.25,
            color: '#22d3ee',
            size: 2.2,
          });
        }
      }

      // Move stars parallax
      stars.forEach((star) => {
        if (!reducedMotion) {
          star.x -= star.speed * dt;
          if (star.x < 0) star.x += ARENA_W;
        }
      });

      // Check waypoint station docking
      coords.forEach((pt, idx) => {
        const dist = Math.hypot(ship.x - pt.x, ship.y - pt.y);
        if (dist < 32 && st.activeIdx !== idx) {
          const isNewDiscovery = !st.visited.has(idx);
          st.activeIdx = idx;
          st.visited.add(idx);
          setActiveIndex(idx);
          setVisitedIndices(new Set(st.visited));
          if (isNewDiscovery) {
            setScore((s) => s + 250);
            setStatusToast(`Docked at ${stations[idx]?.title} (+250 PTS)`);
            spawnBurst(particles, pt.x, pt.y, '#38bdf8', 18);
          } else {
            setStatusToast(`Re-docked at ${stations[idx]?.title}`);
          }
        }
      });

      // Check collectible Energy Orbs
      orbs.forEach((orb) => {
        if (orb.collected) return;
        orb.pulse += dt * 3;
        if (Math.hypot(ship.x - orb.x, ship.y - orb.y) < 26) {
          orb.collected = true;
          setScore((s) => s + 100);
          setStatusToast('NEXUS Energy Shard collected (+100 PTS)');
          spawnBurst(particles, orb.x, orb.y, '#22d3ee', 14);
        }
      });

      // Move asteroids + handle lasers & gentle bounce
      asteroids.forEach((ast) => {
        if (!ast.active) return;
        if (!reducedMotion) {
          ast.x += ast.vx * dt;
          ast.y += ast.vy * dt;
          ast.rot += ast.vRot * dt;
          if (ast.x < -30) ast.x = ARENA_W + 30;
          if (ast.x > ARENA_W + 30) ast.x = -30;
          if (ast.y < -30) ast.y = ARENA_H + 30;
          if (ast.y > ARENA_H + 30) ast.y = -30;
        }

        // Ship bounce (no Game Over frustration — shield deflection!)
        const dx = ship.x - ast.x;
        const dy = ship.y - ast.y;
        const dist = Math.hypot(dx, dy);
        if (dist < ast.r + 16 && dist > 0.1) {
          ship.vx = (dx / dist) * 240;
          ship.vy = (dy / dist) * 240;
          ship.shieldFlash = 1;
          spawnBurst(particles, (ship.x + ast.x) / 2, (ship.y + ast.y) / 2, '#f59e0b', 10);
        }
      });

      // Update lasers
      for (let i = lasers.length - 1; i >= 0; i -= 1) {
        const l = lasers[i];
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        l.life -= dt;

        let hit = false;
        asteroids.forEach((ast) => {
          if (!ast.active || hit) return;
          if (Math.hypot(l.x - ast.x, l.y - ast.y) < ast.r + 6) {
            ast.active = false;
            hit = true;
            setScore((s) => s + 75);
            setStatusToast('Asteroid cleared! (+75 PTS)');
            spawnBurst(particles, ast.x, ast.y, '#38bdf8', 18);
          }
        });

        if (hit || l.life <= 0 || l.x < 0 || l.x > ARENA_W || l.y < 0 || l.y > ARENA_H) {
          lasers.splice(i, 1);
        }
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      // ==================== RENDER ARENA ====================
      ctx.clearRect(0, 0, ARENA_W, ARENA_H);

      // Subtle blueprint coordinate grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= ARENA_W; gx += 50) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, ARENA_H);
        ctx.stroke();
      }
      for (let gy = 0; gy <= ARENA_H; gy += 50) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(ARENA_W, gy);
        ctx.stroke();
      }

      // Starfield
      stars.forEach((star) => {
        ctx.fillStyle = `rgba(186, 230, 253, ${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // Dotted route path connecting stations
      if (coords.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 8]);
        ctx.beginPath();
        ctx.moveTo(coords[0].x, coords[0].y);
        for (let i = 0; i < coords.length - 1; i += 1) {
          const p0 = coords[i];
          const p1 = coords[i + 1];
          const midX = (p0.x + p1.x) / 2;
          ctx.bezierCurveTo(midX, p0.y, midX, p1.y, p1.x, p1.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Waypoint Space Stations
      coords.forEach((pt, idx) => {
        const isCurrent = idx === st.activeIdx;
        const isDocked = st.visited.has(idx);
        const pulseR = isCurrent ? 25 + Math.sin(now * 0.005) * 3 : 20;

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = isCurrent
          ? 'rgba(34, 211, 238, 0.9)'
          : isDocked
            ? 'rgba(56, 189, 248, 0.48)'
            : 'rgba(148, 163, 184, 0.28)';
        ctx.lineWidth = isCurrent ? 2.2 : 1.3;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 13, 0, Math.PI * 2);
        ctx.fillStyle = isCurrent ? '#0ea5e9' : isDocked ? '#1e3a8a' : '#091021';
        ctx.fill();
        ctx.strokeStyle = isCurrent ? '#e0f2fe' : '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stations[idx]?.code || String(idx + 1), pt.x, pt.y + 0.5);

        ctx.fillStyle = isCurrent ? '#f8fafc' : '#94a3b8';
        ctx.font = '600 11px "Inter", sans-serif';
        const label = stations[idx]?.title || '';
        const shortLabel = label.length > 22 ? `${label.slice(0, 20)}…` : label;
        ctx.fillText(shortLabel, pt.x, pt.y + (pt.y > ARENA_H * 0.6 ? -32 : 34));
      });

      // Collectible Energy Orbs
      orbs.forEach((orb) => {
        if (orb.collected) return;
        const glowR = 8 + Math.sin(orb.pulse) * 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, glowR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.24)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#67e8f9';
        ctx.fill();
      });

      // Asteroids
      asteroids.forEach((ast) => {
        if (!ast.active) return;
        ctx.save();
        ctx.translate(ast.x, ast.y);
        ctx.rotate(ast.rot);
        ctx.beginPath();
        const sides = 7;
        for (let i = 0; i < sides; i += 1) {
          const ang = (i / sides) * Math.PI * 2;
          const rad = ast.r * (i % 2 === 0 ? 1 : 0.78);
          if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        ctx.closePath();
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });

      // Lasers
      lasers.forEach((l) => {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.x - l.vx * 0.028, l.y - l.vy * 0.028);
        ctx.stroke();
      });

      // Particles
      particles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Pointer destination reticle if active
      if (pointerTargetRef.current) {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointerTargetRef.current.x, pointerTargetRef.current.y, 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw Player Starship
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.angle);

      if (ship.shieldFlash > 0.05) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${ship.shieldFlash})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Thruster flame
      if (curSpd > 25) {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.moveTo(-14, -4);
        ctx.lineTo(-26 - Math.random() * 7, 0);
        ctx.lineTo(-14, 4);
        ctx.closePath();
        ctx.fill();
      }

      // Wings
      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, -6);
      ctx.lineTo(-2, -16);
      ctx.lineTo(6, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-2, 16);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Hull fuselage
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.ellipse(4, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [autoPilot, reducedMotion, stations]);

  const handleCanvasPointer = (e) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || !st) return;
    setGameStarted(true);
    setAutoPilot(false);

    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    pointerTargetRef.current = { x, y };
  };

  const handleSelectWaypoint = (idx) => {
    setGameStarted(true);
    setAutoPilot(false);
    setActiveIndex(idx);
    const st = stateRef.current;
    if (st && st.coords[idx]) {
      st.activeIdx = idx;
      st.visited.add(idx);
      setVisitedIndices(new Set(st.visited));
      pointerTargetRef.current = { x: st.coords[idx].x, y: st.coords[idx].y };
    }
  };

  const holdPad = (keyName, active) => {
    setGameStarted(true);
    setAutoPilot(false);
    keysRef.current[keyName] = active;
  };

  const allDocked = stations.length > 0 && visitedIndices.size >= stations.length;
  const ActiveIcon = activeStation.icon || Rocket;

  return (
    <section id="roadmap" className="section-block" aria-label="Playable Spaceship Flight Roadmap">
      <div className="container">
        <div className="section-header">
          <span className="section-kicker">
            <Rocket size={13} /> Interactive Mission // NEXUS Starship Voyager
          </span>
          <h2 className="section-title">
            Spaceship <span>Flight Roadmap</span>
          </h2>
          <p className="section-lead">
            Pilot the NEXUS starship across space to dock at every portfolio checkpoint, collect
            energy shards, and blast asteroids — or jump directly to any sector.
          </p>
        </div>

        {/* Game Controls & Score HUD */}
        <div className="roadmap-toolbar">
          <div className="filter-pills" style={{ marginBottom: 0 }} role="tablist" aria-label="Roadmap mission mode">
            <button
              type="button"
              role="tab"
              aria-selected={flightMode === 'milestones'}
              className={`filter-pill ${flightMode === 'milestones' ? 'active' : ''}`}
              onClick={() => setFlightMode('milestones')}
            >
              Journey &amp; Milestones ({milestoneStations.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={flightMode === 'site'}
              className={`filter-pill ${flightMode === 'site' ? 'active' : ''}`}
              onClick={() => setFlightMode('site')}
            >
              Site Deck Sectors ({SITE_SECTORS.length})
            </button>
          </div>

          <div className="roadmap-telemetry">
            <span className="tag-pill" style={{ fontFamily: 'var(--font-mono)', color: '#67e8f9' }}>
              <Zap size={13} /> SCORE: {score}
            </span>
            <span className="tag-pill" style={{ fontFamily: 'var(--font-mono)' }}>
              <Trophy size={13} /> DOCKED: {visitedIndices.size}/{stations.length}
            </span>
            {!reducedMotion && (
              <button
                type="button"
                className={`btn ${autoPilot ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}
                onClick={() => {
                  setGameStarted(true);
                  setAutoPilot((prev) => !prev);
                }}
                aria-pressed={autoPilot}
              >
                <Play size={13} /> {autoPilot ? 'Autopilot ON' : 'Auto-Fly'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.78rem' }}
              onClick={() => resetGame(stations)}
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>
        </div>

        {/* Playable Arcade Space Canvas */}
        <div className="glass-card roadmap-game-shell">
          <div className="roadmap-hud-strip">
            <span style={{ color: allDocked ? '#6ee7b7' : 'var(--accent-cyan-bright)' }}>
              {allDocked
                ? `MISSION COMPLETE — ALL ${stations.length} STATIONS DOCKED! (${score} PTS)`
                : statusToast}
            </span>
            <span className="roadmap-controls-hint">
              WASD / Arrows: Fly • Space: Pulse Laser • Click / Tap: Steer
            </span>
          </div>

          <div className="roadmap-canvas-frame">
            <canvas
              ref={canvasRef}
              width={ARENA_W}
              height={ARENA_H}
              className="roadmap-game-canvas"
              onMouseDown={handleCanvasPointer}
              onTouchStart={(e) => {
                if (e.touches?.[0]) handleCanvasPointer(e.touches[0]);
              }}
              tabIndex={0}
              onFocus={() => setGameStarted(true)}
              aria-label="Playable Spaceship Roadmap Canvas"
            />

            {!gameStarted && (
              <div className="roadmap-start-overlay">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setGameStarted(true);
                    canvasRef.current?.focus();
                  }}
                >
                  <Rocket size={16} /> Launch Flight Controls
                </button>
              </div>
            )}
          </div>

          {/* Touch & Quick Action Bar */}
          <div className="roadmap-arcade-bar">
            <div className="roadmap-dpad" aria-label="Touch Flight Controls">
              <button
                type="button"
                className="btn btn-secondary roadmap-pad-btn"
                onMouseDown={() => holdPad('a', true)}
                onMouseUp={() => holdPad('a', false)}
                onMouseLeave={() => holdPad('a', false)}
                onTouchStart={() => holdPad('a', true)}
                onTouchEnd={() => holdPad('a', false)}
              >
                ←
              </button>
              <button
                type="button"
                className="btn btn-secondary roadmap-pad-btn"
                onMouseDown={() => holdPad('w', true)}
                onMouseUp={() => holdPad('w', false)}
                onMouseLeave={() => holdPad('w', false)}
                onTouchStart={() => holdPad('w', true)}
                onTouchEnd={() => holdPad('w', false)}
              >
                ↑
              </button>
              <button
                type="button"
                className="btn btn-secondary roadmap-pad-btn"
                onMouseDown={() => holdPad('s', true)}
                onMouseUp={() => holdPad('s', false)}
                onMouseLeave={() => holdPad('s', false)}
                onTouchStart={() => holdPad('s', true)}
                onTouchEnd={() => holdPad('s', false)}
              >
                ↓
              </button>
              <button
                type="button"
                className="btn btn-secondary roadmap-pad-btn"
                onMouseDown={() => holdPad('d', true)}
                onMouseUp={() => holdPad('d', false)}
                onMouseLeave={() => holdPad('d', false)}
                onTouchStart={() => holdPad('d', true)}
                onTouchEnd={() => holdPad('d', false)}
              >
                →
              </button>
            </div>

            <button type="button" className="btn btn-accent" onClick={fireLaser}>
              <Crosshair size={15} /> Fire Pulse (Space)
            </button>
          </div>
        </div>

        {/* Accessible Waypoint Quick Rail */}
        <div className="roadmap-station-rail" role="navigation" aria-label="Roadmap Stations">
          {stations.map((station, idx) => {
            const isActive = idx === safeIndex;
            const isVisited = visitedIndices.has(idx);
            return (
              <button
                key={station.id}
                type="button"
                className={`roadmap-station-pill ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectWaypoint(idx)}
              >
                <span className="roadmap-pill-code">{station.code}</span>
                <span className="roadmap-pill-text">
                  <strong>{station.title}</strong>
                  <small>
                    {isVisited ? 'Docked' : 'Unvisited'} • {station.category}
                  </small>
                </span>
              </button>
            );
          })}
        </div>

        {/* Docked Station Detail Card */}
        <motion.div
          key={activeStation.id}
          className="glass-card roadmap-detail-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="roadmap-detail-main">
            <div className="roadmap-detail-icon">
              <ActiveIcon size={22} color="#38bdf8" />
            </div>
            <div style={{ display: 'grid', gap: '0.35rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                <span className="tag-pill" style={{ color: 'var(--accent-cyan-bright)', fontFamily: 'var(--font-mono)' }}>
                  STATION {activeStation.code} • {activeStation.category}
                </span>
                {activeStation.subtitle && (
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {activeStation.subtitle}
                  </span>
                )}
              </div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
                {activeStation.title}
              </h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
                {activeStation.description}
              </p>
              {Array.isArray(activeStation.tags) && activeStation.tags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.35rem' }}>
                  {activeStation.tags.map((tag) => (
                    <span key={tag} className="tag-pill">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ whiteSpace: 'nowrap' }}
            onClick={() => navigateToSection(activeStation.sectionId)}
          >
            Warp to Section <ArrowUpRight size={16} />
          </button>
        </motion.div>
      </div>
    </section>
  );
}

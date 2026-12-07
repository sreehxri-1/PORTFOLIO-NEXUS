import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { NEXUS_PILLARS } from '../../data/portfolioData';

function PortalCameraRig({ activeZoneId, portalOffsetX, isMobile, reducedMotion }) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const introProgress = useRef(reducedMotion ? 1 : 0);
  const userInteracting = useRef(false);
  const targetLookAt = useRef(new THREE.Vector3(portalOffsetX * 0.45, 0.2, 0));

  const startPos = useMemo(
    () => new THREE.Vector3(portalOffsetX + 2.4, 4.4, isMobile ? 18.5 : 16.5),
    [portalOffsetX, isMobile]
  );
  const settledPos = useMemo(
    () => new THREE.Vector3(portalOffsetX * 0.25, isMobile ? 1.75 : 1.35, isMobile ? 10.6 : 8.5),
    [portalOffsetX, isMobile]
  );

  const activePillar = useMemo(
    () => NEXUS_PILLARS.find((p) => p.id === activeZoneId) || null,
    [activeZoneId]
  );

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    // Cinematic approach on initial load, then yield cleanly to user & idle orbit
    if (introProgress.current < 1 && !userInteracting.current) {
      introProgress.current = Math.min(1, introProgress.current + delta * 0.48);
      const t = 1 - Math.pow(1 - introProgress.current, 3);
      camera.position.lerpVectors(startPos, settledPos, t);
    }

    const baseTargetX = isMobile ? 0 : portalOffsetX * 0.35;
    const desiredTarget = activePillar
      ? new THREE.Vector3(
          baseTargetX + activePillar.position[0] * 0.22,
          activePillar.position[1] * 0.2 + 0.18,
          activePillar.position[2] * 0.22
        )
      : new THREE.Vector3(baseTargetX, 0.2, 0);

    targetLookAt.current.lerp(desiredTarget, reducedMotion ? 1 : Math.min(1, delta * 2.6));
    controlsRef.current.target.copy(targetLookAt.current);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={true}
      minDistance={isMobile ? 7.8 : 6.4}
      maxDistance={16}
      maxPolarAngle={Math.PI / 2.04}
      minPolarAngle={Math.PI / 4.2}
      autoRotate={true}
      autoRotateSpeed={reducedMotion ? 0.45 : 1.35}
      onStart={() => {
        userInteracting.current = true;
        introProgress.current = 1;
      }}
    />
  );
}

function AtmosphericDust({ count = 90, reducedMotion }) {
  const pointsRef = useRef();

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 3.5 + (i % 7) * 1.15;
      const theta = i * 2.39996;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = ((i % 11) - 5) * 0.65;
      arr[i * 3 + 2] = Math.sin(theta) * r;
    }
    return arr;
  }, [count]);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05) * (reducedMotion ? 0.45 : 1);
    if (pointsRef.current) {
      pointsRef.current.rotation.y += step * 0.05;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color="#7dd3fc"
        size={0.045}
        transparent
        opacity={0.42}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function PortalIdentityHologram({ imageUrl, reducedMotion }) {
  const holderRef = useRef();
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    if (!imageUrl) {
      setTexture(null);
      return undefined;
    }

    let cancelled = false;
    let loadedTex = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      imageUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        const img = tex.image;
        if (img && img.width && img.height) {
          const aspect = img.width / img.height;
          if (aspect < 1) {
            tex.repeat.set(1, aspect);
            tex.offset.set(0, (1 - aspect) * 0.56);
          } else if (aspect > 1) {
            tex.repeat.set(1 / aspect, 1);
            tex.offset.set((1 - 1 / aspect) * 0.5, 0);
          }
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        loadedTex = tex;
        setTexture(tex);
      },
      undefined,
      () => {
        if (!cancelled) setTexture(null);
      }
    );

    return () => {
      cancelled = true;
      if (loadedTex) loadedTex.dispose();
    };
  }, [imageUrl]);

  useFrame(({ clock }, delta) => {
    const step = Math.min(delta, 0.05) * (reducedMotion ? 0.45 : 1);
    if (holderRef.current) {
      const t = clock.getElapsedTime();
      holderRef.current.position.y = Math.sin(t * 1.4) * 0.08;
      // Continuous smooth 360-degree rotary showcase spin
      holderRef.current.rotation.y += step * 0.85;
    }
  });

  if (!texture) return null;

  return (
    <group ref={holderRef} position={[0, 0, 0]}>
      {/* Bright double-sided circular 3D portrait inside the rotating orbit rings */}
      <mesh renderOrder={2}>
        <circleGeometry args={[1.02, 64]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* Precision cyan & titanium orbital frame ring */}
      <mesh renderOrder={2}>
        <torusGeometry args={[1.05, 0.042, 18, 64]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={0.95}
          metalness={0.85}
          roughness={0.16}
        />
      </mesh>
    </group>
  );
}

function MonumentalPortalCore({ avatarUrl, reducedMotion }) {
  const portalSpinRef = useRef();
  const outerRingRef = useRef();
  const midRingRef = useRef();
  const innerRingRef = useRef();
  const coreRef = useRef();
  const energyArcRef = useRef();

  const radialFins = useMemo(() => Array.from({ length: 12 }, (_, idx) => (idx / 12) * Math.PI * 2), []);

  useFrame(({ clock }, delta) => {
    const step = Math.min(delta, 0.05) * (reducedMotion ? 0.45 : 1);
    const t = clock.getElapsedTime();

    if (portalSpinRef.current) {
      portalSpinRef.current.rotation.y += step * 0.22;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += step * 0.35;
      outerRingRef.current.rotation.y = Math.sin(t * 0.4) * 0.22;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.y += step * 0.72;
      midRingRef.current.rotation.x = Math.PI * 0.34 + Math.sin(t * 0.55) * 0.22;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x -= step * 0.62;
      innerRingRef.current.rotation.z += step * 0.46;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += step * 0.48;
      coreRef.current.rotation.x = Math.sin(t * 0.5) * 0.2;
    }
    if (energyArcRef.current) {
      energyArcRef.current.rotation.z -= step * 0.52;
    }
  });

  return (
    <group position={[0, 0.25, 0]}>
      {/* Primary Monumental Portal Aperture Ring (rotates continuously in 3D) */}
      <group ref={portalSpinRef}>
        <group ref={outerRingRef}>
        <mesh castShadow receiveShadow>
          <torusGeometry args={[2.85, 0.14, 24, 96]} />
          <meshStandardMaterial color="#1e293b" metalness={0.92} roughness={0.22} />
        </mesh>

        {/* Recessed Electric-Blue Energy Channel inside Portal Frame */}
        <mesh>
          <torusGeometry args={[2.72, 0.028, 12, 96]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.85}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>

        {/* 12 Machined Structural Buttress Fins */}
        {radialFins.map((angle, i) => (
          <group key={i} rotation={[0, 0, angle]}>
            <mesh position={[2.85, 0, 0]} castShadow>
              <boxGeometry args={[0.34, 0.12, 0.38]} />
              <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.26} />
            </mesh>
            <mesh position={[2.68, 0, 0]}>
              <boxGeometry args={[0.08, 0.04, 0.24]} />
              <meshStandardMaterial
                color="#22d3ee"
                emissive="#0ea5e9"
                emissiveIntensity={0.75}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Secondary Titanium Gimbal Ring */}
      <mesh ref={midRingRef} castShadow>
        <torusGeometry args={[2.18, 0.055, 20, 84]} />
        <meshStandardMaterial color="#64748b" metalness={0.94} roughness={0.2} />
      </mesh>

      {/* Inner Precision Energy Conduit Ring */}
      <mesh ref={innerRingRef}>
        <torusGeometry args={[1.68, 0.025, 16, 72]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#22d3ee"
          emissiveIntensity={0.7}
          metalness={0.75}
          roughness={0.18}
        />
      </mesh>

      {/* Subtle Energy Horizon Arc */}
      <mesh ref={energyArcRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.45, 0.015, 10, 84, Math.PI * 1.4]} />
        <meshStandardMaterial
          color="#3b82f6"
          emissive="#2563eb"
          emissiveIntensity={0.8}
        />
      </mesh>
      </group>

      {/* Central Optical Glass Containment Shell (subtle low-opacity rim so orbit portrait stays vivid) */}
      <mesh renderOrder={4}>
        <sphereGeometry args={[1.34, 42, 42]} />
        <meshPhysicalMaterial
          color="#bae6fd"
          transparent
          opacity={avatarUrl ? 0.1 : 0.26}
          roughness={0.06}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.05}
          reflectivity={0.9}
          envMapIntensity={1.6}
          depthWrite={false}
        />
      </mesh>

      {/* 3D Portrait Medallion or Obsidian Core Fallback */}
      {avatarUrl ? (
        <PortalIdentityHologram imageUrl={avatarUrl} reducedMotion={reducedMotion} />
      ) : (
        <mesh ref={coreRef} castShadow>
          <icosahedronGeometry args={[0.78, 1]} />
          <meshStandardMaterial
            color="#09152b"
            metalness={0.92}
            roughness={0.18}
            envMapIntensity={1.6}
          />
        </mesh>
      )}

      {/* Illuminated Geodesic Energy Lattice */}
      <mesh ref={avatarUrl ? coreRef : undefined} renderOrder={3}>
        <icosahedronGeometry args={[1.2, 1]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={0.55}
          wireframe
          transparent
          opacity={avatarUrl ? 0.18 : 0.48}
          depthWrite={false}
        />
      </mesh>

      {/* Architectural Obsidian Portal Pedestal Base */}
      <group position={[0, -2.55, 0]}>
        <mesh receiveShadow castShadow position={[0, 0.2, 0]}>
          <cylinderGeometry args={[2.6, 3.1, 0.36, 48]} />
          <meshStandardMaterial color="#050a16" metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh receiveShadow position={[0, 0.39, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.25, 2.34, 64]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.7}
          />
        </mesh>
        {/* Portal Support Pylons */}
        {[-1.95, 1.95].map((x) => (
          <mesh key={x} position={[x, 0.85, 0]} castShadow>
            <boxGeometry args={[0.28, 1.2, 0.48]} />
            <meshStandardMaterial color="#0f172a" metalness={0.88} roughness={0.28} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function GatewayNode({ pillar, isActive, onHover, onSelect, reducedMotion }) {
  const ringRef = useRef();
  const [hovered, setHovered] = useState(false);

  const origin = useMemo(() => new THREE.Vector3(0, -1.9, 0), []);
  const target = useMemo(() => new THREE.Vector3(...pillar.position), [pillar.position]);

  useFrame(({ clock }, delta) => {
    const step = Math.min(delta, 0.05) * (reducedMotion ? 0.45 : 1);
    if (ringRef.current) {
      ringRef.current.rotation.z += step * 0.55;
      ringRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.55) * 0.22 + 1.1;
    }
  });

  const highlighted = hovered || isActive;

  return (
    <group>
      {/* Subtle Energy Conduit Tether */}
      <Line
        points={[origin, target]}
        color={highlighted ? '#38bdf8' : '#1e3a5f'}
        lineWidth={highlighted ? 1.5 : 0.8}
        transparent
        opacity={highlighted ? 0.72 : 0.3}
      />

      <group
        position={pillar.position}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(pillar.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHover(pillar.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Distinct Geometric Core per Gateway */}
        <mesh castShadow>
          {pillar.id === 'tech-lab' ? (
            <octahedronGeometry args={[0.32, 0]} />
          ) : pillar.id === 'creative' ? (
            <icosahedronGeometry args={[0.3, 0]} />
          ) : pillar.id === 'achievements' ? (
            <dodecahedronGeometry args={[0.3, 0]} />
          ) : (
            <sphereGeometry args={[0.28, 24, 24]} />
          )}
          <meshStandardMaterial
            color={highlighted ? '#0f2b52' : '#081224'}
            metalness={0.88}
            roughness={0.18}
            emissive={pillar.color}
            emissiveIntensity={highlighted ? 0.6 : 0.18}
          />
        </mesh>

        {/* Glass Outer Shell */}
        <mesh>
          <sphereGeometry args={[0.42, 20, 20]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transparent
            opacity={0.22}
            roughness={0.08}
            clearcoat={1}
            depthWrite={false}
          />
        </mesh>

        {/* Machined Titanium Ring */}
        <mesh ref={ringRef}>
          <torusGeometry args={[0.58, 0.022, 12, 42]} />
          <meshStandardMaterial
            color={highlighted ? '#38bdf8' : '#475569'}
            metalness={0.92}
            roughness={0.22}
            emissive={highlighted ? '#0ea5e9' : '#000000'}
            emissiveIntensity={highlighted ? 0.55 : 0}
          />
        </mesh>

        {highlighted && (
          <Html position={[0, 0.85, 0]} center distanceFactor={10}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(pillar.id);
              }}
              style={{
                background: 'rgba(3, 6, 14, 0.92)',
                border: '1px solid rgba(56, 189, 248, 0.48)',
                color: '#f8fafc',
                borderRadius: '10px',
                padding: '6px 12px',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 14px 32px rgba(0, 0, 0, 0.72)',
                textAlign: 'left',
              }}
            >
              <div
                style={{
                  fontSize: '10px',
                  fontFamily: 'JetBrains Mono, monospace',
                  color: '#38bdf8',
                  letterSpacing: '0.12em',
                }}
              >
                {pillar.index} // {pillar.category.toUpperCase()}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  fontFamily: 'Syne, sans-serif',
                  marginTop: '1px',
                }}
              >
                {pillar.name}
              </div>
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}

function ArchitecturalFloor() {
  return (
    <group position={[0, -2.5, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[22, 64]} />
        <meshStandardMaterial
          color="#03060f"
          metalness={0.78}
          roughness={0.32}
          envMapIntensity={0.75}
        />
      </mesh>
      {[4.2, 6.8, 10.2].map((r, idx) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[r, r + 0.025, 96]} />
          <meshStandardMaterial
            color={idx === 0 ? '#1e3a5f' : '#0f172a'}
            metalness={0.85}
            roughness={0.3}
            emissive={idx === 0 ? '#0284c7' : '#000000'}
            emissiveIntensity={idx === 0 ? 0.25 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function NexusOrbitalCore({
  activeZone,
  avatarUrl = `${import.meta.env.BASE_URL}sreehari-profile.jpg`,
  onHoverZone,
  onSelectZone,
  reducedMotion = false,
}) {
  const { size } = useThree();
  const nodesOrbitRef = useRef();
  const isMobile = size.width < 900;
  // Offset portal prominently to the right side of the desktop hero
  const portalOffsetX = isMobile ? 0 : 2.35;
  const portalOffsetY = isMobile ? -0.35 : 0.15;

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05) * (reducedMotion ? 0.45 : 1);
    if (nodesOrbitRef.current) {
      nodesOrbitRef.current.rotation.y += step * 0.26;
    }
  });

  return (
    <>
      <color attach="background" args={['#03050a']} />
      <fog attach="fog" args={['#03050a', 11, 28]} />

      <Environment resolution={64}>
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#e2e8f0"
          scale={[10, 2.5, 1]}
          position={[0, 6, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#2563eb"
          scale={[6, 6, 1]}
          position={[-7, 2, -2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#22d3ee"
          scale={[5, 4, 1]}
          position={[7, 2, 2]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Volumetric Blue & Studio Key Lighting */}
      <ambientLight intensity={0.25} color="#94a3b8" />
      <directionalLight
        position={[5, 9, 6]}
        intensity={1.55}
        color="#f1f5f9"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[portalOffsetX - 3.5, 2.8, 3.2]} intensity={3.2} distance={16} color="#2563eb" />
      <pointLight position={[portalOffsetX + 3.2, 1.5, -2.5]} intensity={2.4} distance={15} color="#22d3ee" />
      <pointLight position={[portalOffsetX, 0.2, 1.4]} intensity={1.6} distance={8} color="#38bdf8" />

      <group position={[portalOffsetX, portalOffsetY, 0]} scale={isMobile ? 0.78 : 1}>
        <ArchitecturalFloor />
        <MonumentalPortalCore avatarUrl={avatarUrl} reducedMotion={reducedMotion} />
        <AtmosphericDust count={isMobile ? 42 : 95} reducedMotion={reducedMotion} />

        <group ref={nodesOrbitRef}>
          {NEXUS_PILLARS.map((pillar) => (
            <GatewayNode
              key={pillar.id}
              pillar={pillar}
              isActive={activeZone === pillar.id}
              onHover={(id) => onHoverZone?.(id)}
              onSelect={(id) => onSelectZone?.(id)}
              reducedMotion={reducedMotion}
            />
          ))}
        </group>
      </group>

      <PortalCameraRig
        activeZoneId={activeZone}
        portalOffsetX={portalOffsetX}
        isMobile={isMobile}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

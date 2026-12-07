import React, { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { NEXUS_PILLARS } from '../../data/seedData';

function CameraRig({ activeZoneId }) {
  const { size } = useThree();
  const controlsRef = useRef();
  const targetLookAt = useRef(new THREE.Vector3(0, 0.25, 0));

  const activePillar = useMemo(
    () => NEXUS_PILLARS.find((p) => p.id === activeZoneId) || null,
    [activeZoneId]
  );

  const isCompact = size.width < 768;

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const desired = activePillar
      ? new THREE.Vector3(
          activePillar.position[0] * 0.28,
          activePillar.position[1] * 0.25 + 0.2,
          activePillar.position[2] * 0.28
        )
      : new THREE.Vector3(0, 0.2, 0);

    targetLookAt.current.lerp(desired, Math.min(1, delta * 2.8));
    controlsRef.current.target.copy(targetLookAt.current);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={true}
      minDistance={isCompact ? 9.5 : 7.5}
      maxDistance={17}
      maxPolarAngle={Math.PI / 2.08}
      minPolarAngle={Math.PI / 4.2}
      autoRotate
      autoRotateSpeed={0.28}
    />
  );
}

function CentralOrbitalCore() {
  const outerRingRef = useRef();
  const midRingRef = useRef();
  const innerRingRef = useRef();
  const coreRef = useRef();

  useFrame((_, delta) => {
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y += delta * 0.18;
      outerRingRef.current.rotation.x = Math.PI * 0.36;
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.z -= delta * 0.24;
      midRingRef.current.rotation.y += delta * 0.12;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x += delta * 0.3;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.22;
      coreRef.current.rotation.z += delta * 0.08;
    }
  });

  return (
    <group position={[0, 0.35, 0]}>
      {/* Inner obsidian metallic core */}
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.92, 1]} />
        <meshStandardMaterial
          color="#0a162e"
          metalness={0.88}
          roughness={0.22}
          envMapIntensity={1.4}
        />
      </mesh>

      {/* Precision titanium geodesic wireframe overlay */}
      <mesh>
        <icosahedronGeometry args={[0.96, 1]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.45}
          wireframe
          transparent
          opacity={0.35}
        />
      </mesh>

      {/* Optical glass containment shell */}
      <mesh>
        <sphereGeometry args={[1.38, 48, 48]} />
        <meshPhysicalMaterial
          color="#e0f2fe"
          transmission={0.78}
          opacity={1}
          transparent
          roughness={0.07}
          metalness={0.05}
          ior={1.45}
          thickness={0.55}
          reflectivity={0.85}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Outer brushed titanium gimbal ring */}
      <mesh ref={outerRingRef}>
        <torusGeometry args={[2.35, 0.045, 20, 96]} />
        <meshStandardMaterial color="#64748b" metalness={0.92} roughness={0.22} />
      </mesh>

      {/* Mid dark titanium gimbal ring with subtle cyan accent */}
      <mesh ref={midRingRef}>
        <torusGeometry args={[1.95, 0.032, 16, 84]} />
        <meshStandardMaterial
          color="#334155"
          metalness={0.9}
          roughness={0.26}
          emissive="#0ea5e9"
          emissiveIntensity={0.18}
        />
      </mesh>

      {/* Inner precision cyan ring */}
      <mesh ref={innerRingRef}>
        <torusGeometry args={[1.62, 0.018, 12, 72]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#22d3ee"
          emissiveIntensity={0.55}
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

function OrbitalNode({ pillar, isActive, onHover, onSelect }) {
  const ringRef = useRef();
  const [hovered, setHovered] = useState(false);

  const origin = useMemo(() => new THREE.Vector3(0, 0.35, 0), []);
  const target = useMemo(() => new THREE.Vector3(...pillar.position), [pillar.position]);

  useFrame(({ clock }, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.45;
      ringRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.6) * 0.25 + 1.05;
    }
  });

  const highlighted = hovered || isActive;

  return (
    <group>
      {/* Architectural vector tether from Orbital Core to Node */}
      <Line
        points={[origin, target]}
        color={highlighted ? '#38bdf8' : '#1e293b'}
        lineWidth={highlighted ? 1.4 : 0.85}
        transparent
        opacity={highlighted ? 0.65 : 0.38}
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
        {/* Obsidian metallic node sphere */}
        <mesh>
          <sphereGeometry args={[0.34, 28, 28]} />
          <meshStandardMaterial
            color={highlighted ? '#0f274a' : '#091122'}
            metalness={0.86}
            roughness={0.2}
            emissive={pillar.color}
            emissiveIntensity={highlighted ? 0.42 : 0.14}
          />
        </mesh>

        {/* Glass outer halo */}
        <mesh>
          <sphereGeometry args={[0.44, 24, 24]} />
          <meshPhysicalMaterial
            color="#bae6fd"
            transmission={0.65}
            transparent
            roughness={0.1}
            ior={1.4}
            thickness={0.2}
          />
        </mesh>

        {/* Machined orbital ring around node */}
        <mesh ref={ringRef}>
          <torusGeometry args={[0.62, 0.022, 12, 48]} />
          <meshStandardMaterial
            color={highlighted ? '#38bdf8' : '#475569'}
            metalness={0.9}
            roughness={0.22}
            emissive={highlighted ? '#22d3ee' : '#000000'}
            emissiveIntensity={highlighted ? 0.5 : 0}
          />
        </mesh>

        {highlighted && (
          <Html position={[0, 0.92, 0]} center distanceFactor={11}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(pillar.id);
              }}
              style={{
                background: 'rgba(4, 8, 18, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                color: '#f8fafc',
                borderRadius: '10px',
                padding: '6px 12px',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 12px 28px rgba(0, 0, 0, 0.65)',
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

function ArchitecturalHorizon() {
  return (
    <group position={[0, -2.05, 0]}>
      {/* Dark obsidian reflective deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[18, 64]} />
        <meshStandardMaterial
          color="#040812"
          metalness={0.75}
          roughness={0.34}
          envMapIntensity={0.65}
        />
      </mesh>

      {/* Concentric titanium floor inlays */}
      {[3.4, 5.8, 8.6].map((radius, idx) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <ringGeometry args={[radius, radius + 0.03, 96]} />
          <meshStandardMaterial
            color={idx === 1 ? '#1e3a5f' : '#0f172a'}
            metalness={0.85}
            roughness={0.3}
            emissive={idx === 1 ? '#0ea5e9' : '#000000'}
            emissiveIntensity={idx === 1 ? 0.2 : 0}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function NexusOrbitalCore({ activeZone, onHoverZone, onSelectZone }) {
  return (
    <>
      <color attach="background" args={['#03050a']} />
      <fog attach="fog" args={['#03050a', 11, 27]} />

      {/* Studio Procedural Environment for realistic titanium & glass reflections */}
      <Environment resolution={64}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#e2e8f0"
          scale={[10, 2, 1]}
          position={[0, 6, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#2563eb"
          scale={[6, 6, 1]}
          position={[-7, 2, -3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#22d3ee"
          scale={[5, 4, 1]}
          position={[7, 1.5, 2]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Calibrated Cinematic Lighting */}
      <ambientLight intensity={0.28} color="#94a3b8" />
      <directionalLight position={[6, 9, 6]} intensity={1.35} color="#f1f5f9" />
      <pointLight position={[-6, 2.5, 3]} intensity={2.2} distance={16} color="#2563eb" />
      <pointLight position={[6, 2, -3]} intensity={1.8} distance={15} color="#22d3ee" />

      <ArchitecturalHorizon />
      <CentralOrbitalCore />

      {NEXUS_PILLARS.map((pillar) => (
        <OrbitalNode
          key={pillar.id}
          pillar={pillar}
          isActive={activeZone === pillar.id}
          onHover={(id) => onHoverZone?.(id)}
          onSelect={(id) => onSelectZone?.(id)}
        />
      ))}

      <CameraRig activeZoneId={activeZone} />
    </>
  );
}

import React, { useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Float, Html, OrbitControls, Stars, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { PARK_ZONES } from '../../data/seedData';

function CameraRig({ activeZoneId }) {
  const { camera } = useThree();
  const controlsRef = useRef();
  const targetLookAt = useRef(new THREE.Vector3(0, 0.8, 0));

  const zone = useMemo(
    () => PARK_ZONES.find((z) => z.id === activeZoneId) || PARK_ZONES[0],
    [activeZoneId]
  );

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const desiredTarget = new THREE.Vector3(
      zone.position[0] * 0.42,
      1.1,
      zone.position[2] * 0.42
    );
    targetLookAt.current.lerp(desiredTarget, Math.min(1, delta * 2.5));
    controlsRef.current.target.copy(targetLookAt.current);
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom={true}
      minDistance={9}
      maxDistance={23}
      maxPolarAngle={Math.PI / 2.22}
      minPolarAngle={Math.PI / 6}
      autoRotate
      autoRotateSpeed={0.38}
    />
  );
}

function FerrisWheel({ position, color, onSelect, isActive }) {
  const wheelRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (wheelRef.current) {
      wheelRef.current.rotation.z += delta * 0.28;
    }
  });

  const spokes = 8;
  const radius = 2.1;

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect('projects');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Support A-frame legs */}
      <mesh position={[-0.75, 1.45, 0.55]} rotation={[0.18, 0, -0.24]}>
        <cylinderGeometry args={[0.07, 0.1, 3.3, 12]} />
        <meshStandardMaterial color="#253257" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0.75, 1.45, 0.55]} rotation={[0.18, 0, 0.24]}>
        <cylinderGeometry args={[0.07, 0.1, 3.3, 12]} />
        <meshStandardMaterial color="#253257" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[-0.75, 1.45, -0.55]} rotation={[-0.18, 0, -0.24]}>
        <cylinderGeometry args={[0.07, 0.1, 3.3, 12]} />
        <meshStandardMaterial color="#253257" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0.75, 1.45, -0.55]} rotation={[-0.18, 0, 0.24]}>
        <cylinderGeometry args={[0.07, 0.1, 3.3, 12]} />
        <meshStandardMaterial color="#253257" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Rotating Wheel */}
      <group ref={wheelRef} position={[0, 2.85, 0]}>
        <mesh>
          <torusGeometry args={[radius, 0.08, 16, 48]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={hovered || isActive ? 1.5 : 0.75}
          />
        </mesh>
        <mesh position={[0, 0, -0.28]}>
          <torusGeometry args={[radius * 0.72, 0.04, 12, 36]} />
          <meshStandardMaterial color="#f4b942" emissive="#f4b942" emissiveIntensity={0.45} />
        </mesh>

        {Array.from({ length: spokes }).map((_, idx) => {
          const angle = (idx / spokes) * Math.PI * 2;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          return (
            <group key={idx}>
              <mesh position={[x * 0.5, y * 0.5, 0]} rotation={[0, 0, angle + Math.PI / 2]}>
                <cylinderGeometry args={[0.025, 0.025, radius, 8]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.8} />
              </mesh>
              <mesh position={[x, y, 0]}>
                <boxGeometry args={[0.34, 0.34, 0.42]} />
                <meshStandardMaterial
                  color={idx % 2 === 0 ? '#38d9f5' : '#f4b942'}
                  emissive={idx % 2 === 0 ? '#38d9f5' : '#f4b942'}
                  emissiveIntensity={0.6}
                />
              </mesh>
            </group>
          );
        })}
      </group>

      <PavilionLabel
        title="Skywheel Observatory"
        subtitle="Projects & Case Studies"
        color={color}
        y={5.45}
        visible={hovered || isActive}
        onClick={() => onSelect('projects')}
      />
    </group>
  );
}

function RollerCoaster({ position, color, onSelect, isActive }) {
  const trainRef = useRef();
  const [hovered, setHovered] = useState(false);

  const curve = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-2.1, 0.5, 1.4),
        new THREE.Vector3(-1.3, 2.3, 0.6),
        new THREE.Vector3(0, 3.1, -0.8),
        new THREE.Vector3(1.5, 1.8, -1.2),
        new THREE.Vector3(2.0, 0.75, 0.9),
        new THREE.Vector3(0.4, 1.4, 1.8),
      ],
      true
    );
  }, []);

  useFrame(({ clock }) => {
    if (!trainRef.current) return;
    const t = (clock.getElapsedTime() * 0.14) % 1;
    const pos = curve.getPointAt(t);
    trainRef.current.position.copy(pos);
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect('skills');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh>
        <tubeGeometry args={[curve, 64, 0.09, 10, true]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered || isActive ? 1.4 : 0.7}
        />
      </mesh>

      {/* Support pillars */}
      {[
        [-1.3, 1.1, 0.6, 2.2],
        [0, 1.5, -0.8, 3.0],
        [1.5, 0.9, -1.2, 1.8],
      ].map(([x, y, z, h], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.05, 0.08, h, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.7} />
        </mesh>
      ))}

      {/* Gliding Coaster Car */}
      <mesh ref={trainRef}>
        <sphereGeometry args={[0.24, 16, 16]} />
        <meshStandardMaterial color="#f4b942" emissive="#f4b942" emissiveIntensity={1.6} />
      </mesh>

      <PavilionLabel
        title="Velocity Coaster"
        subtitle="Technical Skills"
        color={color}
        y={3.9}
        visible={hovered || isActive}
        onClick={() => onSelect('skills')}
      />
    </group>
  );
}

function GrandGateway({ position, color, onSelect, isActive }) {
  const [hovered, setHovered] = useState(false);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect('about');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[-1.4, 1.4, 0]}>
        <cylinderGeometry args={[0.16, 0.22, 2.8, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[1.4, 1.4, 0]}>
        <cylinderGeometry args={[0.16, 0.22, 2.8, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 2.5, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[1.4, 0.14, 16, 36, Math.PI]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered || isActive ? 1.5 : 0.85}
        />
      </mesh>

      <Float speed={2.2} rotationIntensity={0.4} floatIntensity={0.4}>
        <mesh position={[0, 3.25, 0]}>
          <octahedronGeometry args={[0.35, 0]} />
          <meshStandardMaterial color="#38d9f5" emissive="#38d9f5" emissiveIntensity={1.2} />
        </mesh>
      </Float>

      <PavilionLabel
        title="Grand Gateway"
        subtitle="About Me"
        color={color}
        y={4.2}
        visible={hovered || isActive}
        onClick={() => onSelect('about')}
      />
    </group>
  );
}

function AmphitheaterPavilion({ position, color, onSelect, isActive }) {
  const [hovered, setHovered] = useState(false);
  const barsRef = useRef([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    barsRef.current.forEach((mesh, idx) => {
      if (mesh) {
        mesh.scale.y = 0.6 + Math.abs(Math.sin(t * 2.6 + idx * 0.9)) * 1.15;
      }
    });
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect('creative');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.8, 2.1, 0.4, 24]} />
        <meshStandardMaterial color="#17203a" metalness={0.5} />
      </mesh>

      {/* Equalizer Neon Pillars */}
      {[-0.9, -0.45, 0, 0.45, 0.9].map((x, idx) => (
        <mesh
          key={idx}
          ref={(el) => (barsRef.current[idx] = el)}
          position={[x, 1.15, -0.2]}
        >
          <boxGeometry args={[0.24, 1.3, 0.24]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? color : '#38d9f5'}
            emissive={idx % 2 === 0 ? color : '#38d9f5'}
            emissiveIntensity={hovered || isActive ? 1.5 : 0.75}
          />
        </mesh>
      ))}

      {/* Stage Arch */}
      <mesh position={[0, 1.7, -0.5]} rotation={[0.2, 0, 0]}>
        <torusGeometry args={[1.7, 0.08, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#f4b942" emissive="#f4b942" emissiveIntensity={0.6} />
      </mesh>

      <PavilionLabel
        title="Starlight Amphitheater"
        subtitle="Music, Film & Design"
        color={color}
        y={3.85}
        visible={hovered || isActive}
        onClick={() => onSelect('creative')}
      />
    </group>
  );
}

function ClockworkTower({ position, color, onSelect, isActive }) {
  const ringRef = useRef();
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * 0.75;
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect('experience');
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 1.65, 0]}>
        <cylinderGeometry args={[0.55, 0.95, 3.3, 8]} />
        <meshStandardMaterial color="#1f2947" metalness={0.6} roughness={0.35} />
      </mesh>

      <group ref={ringRef} position={[0, 2.7, 0]}>
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[1.25, 0.07, 12, 32]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={hovered || isActive ? 1.5 : 0.8}
          />
        </mesh>
      </group>

      <PavilionLabel
        title="Clockwork Promenade"
        subtitle="Experience & Education"
        color={color}
        y={4.25}
        visible={hovered || isActive}
        onClick={() => onSelect('experience')}
      />
    </group>
  );
}

function BeaconPavilion({ position, color, title, subtitle, targetSection, onSelect, isActive }) {
  const [hovered, setHovered] = useState(false);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(targetSection);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[1.2, 1.45, 0.5, 6]} />
        <meshStandardMaterial color="#1a2442" metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.4, 0]}>
        <coneGeometry args={[0.75, 2.0, 6]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered || isActive ? 1.3 : 0.6}
          wireframe={false}
        />
      </mesh>
      <PavilionLabel
        title={title}
        subtitle={subtitle}
        color={color}
        y={3.15}
        visible={hovered || isActive}
        onClick={() => onSelect(targetSection)}
      />
    </group>
  );
}

function PavilionLabel({ title, subtitle, color, y, visible, onClick }) {
  if (!visible) return null;
  return (
    <Html position={[0, y, 0]} center distanceFactor={14}>
      <button
        type="button"
        onClick={onClick}
        style={{
          background: 'rgba(8, 11, 22, 0.92)',
          border: `1px solid ${color}`,
          color: '#f6f7fb',
          borderRadius: '12px',
          padding: '6px 12px',
          whiteSpace: 'nowrap',
          cursor: 'pointer',
          boxShadow: `0 8px 24px rgba(0,0,0,0.55), 0 0 18px ${color}44`,
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'Syne, sans-serif' }}>
          {title}
        </div>
        <div style={{ fontSize: '10px', color: color }}>{subtitle} • Click to Visit</div>
      </button>
    </Html>
  );
}

export default function AmusementParkScene({ activeZone, onSelectZone }) {
  return (
    <>
      <color attach="background" args={['#070913']} />
      <fog attach="fog" args={['#070913', 14, 38]} />

      <ambientLight intensity={0.55} />
      <directionalLight position={[10, 14, 8]} intensity={1.1} color="#fde68a" />
      <pointLight position={[-6, 5, -2]} intensity={1.4} color="#38d9f5" />
      <pointLight position={[6, 5, -2]} intensity={1.4} color="#ff5c8a" />
      <pointLight position={[0, 4, 5]} intensity={1.2} color="#f4b942" />

      <Stars radius={55} depth={30} count={1800} factor={3.2} saturation={0.4} fade speed={0.8} />
      <Sparkles count={70} scale={[18, 7, 18]} size={2.4} speed={0.3} color="#f4b942" />

      {/* Park Grounds & Promenade Rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <circleGeometry args={[18, 64]} />
        <meshStandardMaterial color="#0c1224" roughness={0.85} metalness={0.15} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[4.4, 4.75, 64]} />
        <meshStandardMaterial color="#f4b942" emissive="#f4b942" emissiveIntensity={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[7.4, 7.62, 64]} />
        <meshStandardMaterial color="#38d9f5" emissive="#38d9f5" emissiveIntensity={0.35} />
      </mesh>

      {/* Central Plaza Fountain Spire */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[1.6, 1.9, 0.5, 32]} />
          <meshStandardMaterial color="#18223f" metalness={0.6} />
        </mesh>
        <Float speed={1.8} floatIntensity={0.35}>
          <mesh position={[0, 1.45, 0]}>
            <icosahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial color="#f4b942" emissive="#f4b942" emissiveIntensity={1.1} />
          </mesh>
        </Float>
      </group>

      {/* 7 Park Pavilions */}
      <GrandGateway
        position={[0, 0, 5.4]}
        color="#f4b942"
        onSelect={onSelectZone}
        isActive={activeZone === 'about'}
      />
      <FerrisWheel
        position={[-5.6, 0, -1.6]}
        color="#38d9f5"
        onSelect={onSelectZone}
        isActive={activeZone === 'projects'}
      />
      <RollerCoaster
        position={[5.6, 0, -1.8]}
        color="#ff5c8a"
        onSelect={onSelectZone}
        isActive={activeZone === 'skills'}
      />
      <ClockworkTower
        position={[-3.4, 0, -5.8]}
        color="#a78bfa"
        onSelect={onSelectZone}
        isActive={activeZone === 'experience'}
      />
      <AmphitheaterPavilion
        position={[3.4, 0, -5.8]}
        color="#34d399"
        onSelect={onSelectZone}
        isActive={activeZone === 'creative'}
      />
      <BeaconPavilion
        position={[-6.4, 0, 3.0]}
        color="#fb923c"
        title="Hall of Trophies"
        subtitle="Certificates & Awards"
        targetSection="certificates"
        onSelect={onSelectZone}
        isActive={activeZone === 'certificates'}
      />
      <BeaconPavilion
        position={[6.4, 0, 3.0]}
        color="#f472b6"
        title="Ticket Booth"
        subtitle="Resume & Contact"
        targetSection="contact"
        onSelect={onSelectZone}
        isActive={activeZone === 'contact'}
      />

      <CameraRig activeZoneId={activeZone} />
    </>
  );
}

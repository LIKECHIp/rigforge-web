"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Grid, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { Domain } from "@/lib/types";

interface SceneProps {
  domain: Domain;
  reducedMotion: boolean;
}

const DOMAIN_ACCENT: Record<Domain, string> = {
  PC: "#00E5FF",
  LAPTOP: "#FFB020",
  PHONE: "#10B981",
};

const DOMAIN_RIM: Record<Domain, string> = {
  PC: "#FFB020",
  LAPTOP: "#00E5FF",
  PHONE: "#00E5FF",
};

/** Helper easing for cinematic scroll-driven exploded view */
function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function SpinningFan({
  position,
  rotation = [0, 0, 0],
  radius = 0.28,
  color = "#00E5FF",
  speed = 3.2,
  reducedMotion = false,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  radius?: number;
  color?: string;
  speed?: number;
  reducedMotion?: boolean;
}) {
  const bladesRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!reducedMotion && bladesRef.current) {
      bladesRef.current.rotation.z += delta * speed;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <torusGeometry args={[radius, 0.028, 14, 36]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={color}
          emissiveIntensity={1.65}
          roughness={0.22}
          metalness={0.85}
        />
      </mesh>
      <mesh position={[0, 0, 0.014]}>
        <torusGeometry args={[radius * 0.85, 0.01, 8, 36]} />
        <meshBasicMaterial color={color} transparent opacity={0.92} />
      </mesh>
      <group ref={bladesRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.25, radius * 0.25, 0.045, 18]} />
          <meshStandardMaterial color="#0f172a" metalness={0.92} roughness={0.18} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const angle = (i * Math.PI * 2) / 7;
          return (
            <group key={i} rotation={[0, 0, angle]}>
              <mesh position={[radius * 0.5, 0, 0]} rotation={[0.42, 0, 0]}>
                <boxGeometry args={[radius * 0.62, radius * 0.145, 0.016]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  emissive={color}
                  emissiveIntensity={0.26}
                  roughness={0.28}
                  metalness={0.65}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/**
 * MotionSites Auvane + Emberbun-inspired exploded-view PC Tower.
 * One smoothed scroll value drives every layer: glass side panel parts forward,
 * GPU slides outward, RAM sticks rise, AIO pump pulls free, and fans step forward —
 * then reassembles cleanly when scrolling back up.
 */
function PCTowerModel({
  reducedMotion,
  explodeRef,
}: {
  reducedMotion: boolean;
  explodeRef: React.MutableRefObject<number>;
}) {
  const accent = "#00E5FF";
  const glassRef = useRef<THREE.Mesh>(null);
  const moboRef = useRef<THREE.Group>(null);
  const gpuRef = useRef<THREE.Group>(null);
  const ramRef = useRef<THREE.Group>(null);
  const aioRef = useRef<THREE.Group>(null);
  const fansRef = useRef<THREE.Group>(null);
  const psuRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const e = explodeRef.current; // 0 (assembled) -> 1 (full exploded anatomy)
    if (glassRef.current) {
      glassRef.current.position.x = 0.85 + e * 1.15;
      glassRef.current.position.z = -0.05 + e * 0.25;
      glassRef.current.rotation.y = e * 0.18;
    }
    if (moboRef.current) {
      moboRef.current.position.x = -0.48 - e * 0.55;
    }
    if (gpuRef.current) {
      gpuRef.current.position.x = 0.08 + e * 0.72;
      gpuRef.current.position.y = -0.1 - e * 0.12;
      gpuRef.current.position.z = -0.08 + e * 0.16;
    }
    if (ramRef.current) {
      ramRef.current.position.y = 0.68 + e * 0.58;
      ramRef.current.position.x = -0.34 - e * 0.12;
    }
    if (aioRef.current) {
      aioRef.current.position.x = -0.26 + e * 0.42;
      aioRef.current.position.y = 0.68 + e * 0.16;
    }
    if (fansRef.current) {
      fansRef.current.position.z = 1.12 + e * 0.68;
    }
    if (psuRef.current) {
      psuRef.current.position.y = -1.16 - e * 0.42;
    }
  });

  return (
    <group position={[0, -0.05, 0]} rotation={[0.08, -0.48, 0]}>
      {/* Main anodized chassis frame */}
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[1.68, 3.12, 2.38]} />
        <meshStandardMaterial color="#0e1627" metalness={0.85} roughness={0.26} transparent opacity={0.58} />
      </mesh>
      <lineSegments position={[0, 0, -0.05]}>
        <edgesGeometry args={[new THREE.BoxGeometry(1.7, 3.14, 2.4)]} />
        <lineBasicMaterial color={accent} transparent opacity={0.42} />
      </lineSegments>

      {/* Tempered glass panel (slides forward/open on scroll) */}
      <mesh ref={glassRef} position={[0.85, 0.15, -0.05]}>
        <boxGeometry args={[0.045, 2.6, 2.2]} />
        <meshPhysicalMaterial
          color="#a5f3fc"
          transparent
          opacity={0.18}
          roughness={0.05}
          metalness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* PSU shroud */}
      <group ref={psuRef} position={[0, -1.16, -0.05]}>
        <mesh>
          <boxGeometry args={[1.54, 0.58, 2.24]} />
          <meshStandardMaterial color="#0a101d" metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh position={[0.78, 0.28, 0]}>
          <boxGeometry args={[0.03, 0.045, 2.12]} />
          <meshBasicMaterial color={accent} />
        </mesh>
        <mesh position={[0.78, -0.02, 0.5]}>
          <boxGeometry args={[0.025, 0.22, 0.5]} />
          <meshStandardMaterial color="#111827" emissive="#FFB020" emissiveIntensity={0.4} />
        </mesh>
      </group>

      {/* Motherboard PCB */}
      <group ref={moboRef} position={[-0.48, 0.28, -0.18]}>
        <mesh>
          <boxGeometry args={[0.09, 1.98, 1.58]} />
          <meshStandardMaterial color="#131c2e" metalness={0.55} roughness={0.38} />
        </mesh>
        {[-0.45, -0.15, 0.15, 0.45, 0.72].map((y, idx) => (
          <mesh key={idx} position={[0.052, y, 0]}>
            <boxGeometry args={[0.015, 0.02, 1.24]} />
            <meshBasicMaterial color={idx % 2 === 0 ? accent : "#38bdf8"} transparent opacity={0.42} />
          </mesh>
        ))}
        {/* VRM heatsink */}
        <mesh position={[0.1, 0.55, -0.45]}>
          <boxGeometry args={[0.16, 0.65, 0.26]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.22} />
        </mesh>
      </group>

      {/* AIO CPU cooler pump block */}
      <group ref={aioRef} position={[-0.26, 0.68, -0.25]} rotation={[0, Math.PI / 2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.27, 0.29, 0.26, 32]} />
          <meshStandardMaterial color="#0f172a" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, 0.14]}>
          <torusGeometry args={[0.18, 0.02, 14, 36]} />
          <meshBasicMaterial color={accent} />
        </mesh>
        <mesh position={[0, 0, 0.145]}>
          <torusGeometry args={[0.1, 0.012, 10, 28]} />
          <meshBasicMaterial color="#FFB020" />
        </mesh>
      </group>

      {/* Dual/Quad Channel DDR5 RGB RAM */}
      <group ref={ramRef} position={[-0.34, 0.68, 0]}>
        {[0.08, 0.165, 0.25, 0.335].map((z, i) => (
          <group key={i} position={[0, 0, z]}>
            <mesh>
              <boxGeometry args={[0.23, 0.7, 0.042]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.18} />
            </mesh>
            <mesh position={[0.12, 0, 0]}>
              <boxGeometry args={[0.022, 0.66, 0.036]} />
              <meshBasicMaterial color={i % 2 === 0 ? accent : "#38bdf8"} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Massive Triple-Fan GPU Block */}
      <group ref={gpuRef} position={[0.08, -0.1, -0.08]}>
        <mesh>
          <boxGeometry args={[0.92, 0.28, 1.62]} />
          <meshStandardMaterial color="#1b263b" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.47, 0.05, 0]}>
          <boxGeometry args={[0.028, 0.052, 1.54]} />
          <meshBasicMaterial color={accent} />
        </mesh>
        <mesh position={[0.47, -0.06, 0]}>
          <boxGeometry args={[0.022, 0.024, 0.78]} />
          <meshBasicMaterial color="#FFB020" />
        </mesh>
      </group>

      {/* 3 Front Intake RGB Fans (step forward on scroll) */}
      <group ref={fansRef} position={[0.02, 0, 1.12]}>
        {[0.94, 0.24, -0.46].map((y, idx) => (
          <SpinningFan
            key={idx}
            position={[0, y, 0]}
            rotation={[0, 0, 0]}
            radius={0.3}
            color={idx === 1 ? "#38bdf8" : accent}
            speed={3.2 + idx * 0.3}
            reducedMotion={reducedMotion}
          />
        ))}
      </group>

      {/* Rear Exhaust Fan */}
      <SpinningFan
        position={[-0.08, 0.8, -1.24]}
        rotation={[0, Math.PI, 0]}
        radius={0.26}
        color="#10B981"
        speed={3.8}
        reducedMotion={reducedMotion}
      />

      {/* Top Radiator glow */}
      <mesh position={[0, 1.57, -0.05]}>
        <boxGeometry args={[1.15, 0.045, 1.96]} />
        <meshBasicMaterial color={accent} transparent opacity={0.36} />
      </mesh>

      {/* Subtle horizon pedestal ring cutting out the tower silhouette */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.78, -0.05]}>
        <torusGeometry args={[2.1, 0.015, 10, 72]} />
        <meshBasicMaterial color={accent} transparent opacity={0.34} />
      </mesh>
      <mesh rotation={[Math.PI / 2.25, 0.18, 0]} position={[0, -0.08, -0.05]}>
        <torusGeometry args={[2.55, 0.01, 8, 72]} />
        <meshBasicMaterial color="#FFB020" transparent opacity={0.2} />
      </mesh>
    </group>
  );
}

/** Anodized Laptop that opens & separates its display plane on scroll */
function LaptopModel({
  reducedMotion,
  explodeRef,
}: {
  reducedMotion: boolean;
  explodeRef: React.MutableRefObject<number>;
}) {
  const accent = "#FFB020";
  const lidRef = useRef<THREE.Group>(null);
  const screenRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, d) => {
    const e = explodeRef.current;
    if (lidRef.current) lidRef.current.rotation.x = -0.24 - e * 0.25;
    if (screenRef.current) screenRef.current.position.z = 0.052 + e * 0.42;
    if (!reducedMotion && ringRef.current) ringRef.current.rotation.z += d * 0.35;
  });

  return (
    <group position={[0, -0.32, 0]} rotation={[0.16, -0.44, 0]}>
      <mesh position={[0, 0, 0.45]}>
        <boxGeometry args={[3.25, 0.12, 2.1]} />
        <meshStandardMaterial color="#192130" metalness={0.94} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.064, 0.24]}>
        <boxGeometry args={[2.76, 0.015, 1.04]} />
        <meshStandardMaterial color="#0b111e" emissive={accent} emissiveIntensity={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.064, 1.08]}>
        <boxGeometry args={[0.96, 0.012, 0.58]} />
        <meshStandardMaterial color="#243044" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.0, 1.51]}>
        <boxGeometry args={[3.2, 0.022, 0.022]} />
        <meshBasicMaterial color={accent} />
      </mesh>

      <group ref={lidRef} position={[0, 0.06, -0.56]} rotation={[-0.24, 0, 0]}>
        <mesh position={[0, 1.04, 0]}>
          <boxGeometry args={[3.25, 2.06, 0.095]} />
          <meshStandardMaterial color="#121a28" metalness={0.92} roughness={0.18} />
        </mesh>
        <mesh ref={screenRef} position={[0, 1.06, 0.052]}>
          <planeGeometry args={[3.0, 1.84]} />
          <meshStandardMaterial
            color="#0b1324"
            emissive="#0ea5e9"
            emissiveIntensity={0.42}
            roughness={0.1}
            metalness={0.32}
          />
        </mesh>
        <lineSegments position={[0, 1.04, 0]}>
          <edgesGeometry args={[new THREE.BoxGeometry(3.26, 2.07, 0.105)]} />
          <lineBasicMaterial color={accent} transparent opacity={0.42} />
        </lineSegments>
      </group>

      <mesh ref={ringRef} rotation={[Math.PI / 2.35, 0.25, 0]} position={[0, 0.8, 0]}>
        <torusGeometry args={[2.55, 0.014, 10, 72]} />
        <meshBasicMaterial color={accent} transparent opacity={0.32} />
      </mesh>
    </group>
  );
}

/** Titanium Flagship Smartphone whose OLED glass & camera island separate on scroll */
function PhoneModel({
  reducedMotion,
  explodeRef,
}: {
  reducedMotion: boolean;
  explodeRef: React.MutableRefObject<number>;
}) {
  const accent = "#10B981";
  const screenRef = useRef<THREE.Mesh>(null);
  const camRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, d) => {
    const e = explodeRef.current;
    if (screenRef.current) screenRef.current.position.z = 0.084 + e * 0.52;
    if (camRef.current) camRef.current.position.z = -0.1 - e * 0.48;
    if (!reducedMotion && ringRef.current) ringRef.current.rotation.z -= d * 0.42;
  });

  return (
    <group position={[0, 0, 0]} rotation={[0.08, -0.36, -0.05]}>
      <mesh>
        <boxGeometry args={[1.42, 2.86, 0.17]} />
        <meshStandardMaterial color="#1b2432" metalness={0.96} roughness={0.16} />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(1.43, 2.87, 0.18)]} />
        <lineBasicMaterial color={accent} transparent opacity={0.52} />
      </lineSegments>
      <mesh ref={screenRef} position={[0, 0, 0.084]}>
        <planeGeometry args={[1.3, 2.7]} />
        <meshStandardMaterial
          color="#06161d"
          emissive="#10B981"
          emissiveIntensity={0.34}
          roughness={0.07}
          metalness={0.42}
        />
      </mesh>
      <group ref={camRef} position={[-0.3, 0.86, -0.1]}>
        <mesh>
          <boxGeometry args={[0.58, 0.74, 0.065]} />
          <meshStandardMaterial color="#0f172a" metalness={0.92} roughness={0.16} />
        </mesh>
        {[[0.12, 0.17], [0.12, -0.17], [-0.12, 0]].map(([cx, cy], idx) => (
          <mesh key={idx} position={[cx, cy, -0.042]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.105, 0.115, 0.045, 24]} />
            <meshStandardMaterial color="#020617" emissive="#00E5FF" emissiveIntensity={0.42} metalness={0.92} roughness={0.08} />
          </mesh>
        ))}
      </group>
      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.4, 0]}>
        <torusGeometry args={[2.0, 0.014, 10, 72]} />
        <meshBasicMaterial color={accent} transparent opacity={0.36} />
      </mesh>
    </group>
  );
}

function RigContent({ domain, reducedMotion }: SceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const scrollRatio = useRef(0);
  const explodeRef = useRef(0);

  React.useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRatio.current = Math.min(1, window.scrollY / max);
    };
    onScroll();
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const sr = scrollRatio.current;

    // Auvane/Emberbun single smoothed scroll window:
    // Assembles cleanly at hero (0), explodes smoothly through story runway (~0.10–0.45),
    // and gently reassembles lower down (~0.62–0.85) so the whole page breathes like a film.
    const explodeIn = smoothstep(0.06, 0.28, sr);
    const explodeOut = smoothstep(0.55, 0.78, sr);
    const targetExplode = explodeIn * (1 - explodeOut);
    explodeRef.current = reducedMotion
      ? targetExplode
      : THREE.MathUtils.lerp(explodeRef.current, targetExplode, Math.min(1, delta * 5.2));

    const targetY =
      pointer.current.x * 0.34 +
      (reducedMotion ? 0 : Math.sin(t * 0.3) * 0.14) +
      sr * 1.15;
    const targetX = pointer.current.y * 0.12 - explodeRef.current * 0.08;
    const targetPosX = THREE.MathUtils.lerp(2.2, 1.85, explodeRef.current);

    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, Math.min(1, delta * 3.8));
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, Math.min(1, delta * 3.8));
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetPosX, Math.min(1, delta * 3.2));
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.12 + explodeRef.current * 0.15, Math.min(1, delta * 3));
  });

  const accent = useMemo(() => DOMAIN_ACCENT[domain], [domain]);
  const rim = useMemo(() => DOMAIN_RIM[domain], [domain]);

  return (
    <>
      <color attach="background" args={["#06080E"]} />
      <fog attach="fog" args={["#06080E", 9, 24]} />
      {/* Procedural studio softbox IBL (zero remote HDR fetches) for crisp metallic PBR edges */}
      <Environment resolution={64} frames={1} environmentIntensity={0.75}>
        <Lightformer form="ring" intensity={1.8} position={[0, 8, 2]} rotation={[Math.PI / 2, 0, 0]} scale={12} color="#cceeff" />
        <Lightformer form="rect" intensity={2.4} position={[7, 3, 4]} rotation={[0, -Math.PI / 2.6, 0]} scale={[6, 10, 1]} color={accent} />
        <Lightformer form="rect" intensity={1.6} position={[-6, 1, 3]} rotation={[0, Math.PI / 2.8, 0]} scale={[5, 9, 1]} color={rim} />
        <Lightformer form="rect" intensity={0.9} position={[0, -4, 4]} rotation={[-Math.PI / 3, 0, 0]} scale={[14, 4, 1]} color="#1e293b" />
      </Environment>
      {/* Studio three-point lighting so dark anodized edges cut cleanly off obsidian */}
      <hemisphereLight args={["#cceeff", "#0b1120", 0.5]} />
      <directionalLight position={[5, 6, 5]} intensity={1.55} color="#f0f8ff" />
      <pointLight position={[3.2, 2.2, 3.2]} intensity={2.4} color={accent} distance={15} />
      <pointLight position={[-3.8, -0.8, 2.4]} intensity={1.5} color={rim} distance={14} />

      <group ref={groupRef} position={[2.2, 0.12, -0.2]} scale={1.12}>
        <Float
          speed={reducedMotion ? 0 : 1.35}
          rotationIntensity={reducedMotion ? 0 : 0.12}
          floatIntensity={reducedMotion ? 0 : 0.28}
        >
          {domain === "PC" ? (
            <PCTowerModel reducedMotion={reducedMotion} explodeRef={explodeRef} />
          ) : domain === "LAPTOP" ? (
            <LaptopModel reducedMotion={reducedMotion} explodeRef={explodeRef} />
          ) : (
            <PhoneModel reducedMotion={reducedMotion} explodeRef={explodeRef} />
          )}
        </Float>
      </group>

      <Grid
        position={[0, -2.55, 0]}
        args={[30, 30]}
        cellSize={1}
        cellThickness={0.5}
        cellColor={accent}
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#1e293b"
        fadeDistance={22}
        fadeStrength={1.55}
      />

      {!reducedMotion && (
        <Sparkles
          count={52}
          scale={[15, 7, 7]}
          size={1.8}
          speed={0.25}
          opacity={0.44}
          color={accent}
        />
      )}
    </>
  );
}

export default function RigforgeScene({ domain, reducedMotion }: SceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.35, 6.2], fov: 38 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }}
    >
      <RigContent domain={domain} reducedMotion={reducedMotion} />
    </Canvas>
  );
}

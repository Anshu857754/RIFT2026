import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls, Sphere, Stars, Points, PointMaterial } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

function Network() {
  const groupRef = useRef<THREE.Group>(null);

  const nodes = useMemo(() => {
    return Array.from({ length: 18 }).map((_, index) => ({
      id: index,
      position: new THREE.Vector3(
        Math.sin(index * 0.45) * 3.2,
        Math.cos(index * 0.8) * 2.2,
        (Math.sin(index * 0.23) - 0.5) * 3
      )
    }));
  }, []);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.16;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.23) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {nodes.map((node) => (
        <Sphere key={node.id} position={node.position.toArray()} args={[0.08, 16, 16]}>
          <meshStandardMaterial emissive="#22d3ee" color="#67e8f9" emissiveIntensity={1.8} />
        </Sphere>
      ))}
      {nodes.map((node, idx) => {
        const target = nodes[(idx + 5) % nodes.length];
        return (
          <Line
            key={`line-${node.id}`}
            points={[node.position.toArray(), target.position.toArray()]}
            color="#7dd3fc"
            lineWidth={0.7}
            transparent
            opacity={0.5}
          />
        );
      })}
    </group>
  );
}

function FloatingBlocks() {
  const meshRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y = state.clock.elapsedTime * 0.12;
    meshRef.current.children.forEach((child, idx) => {
      child.position.y = Math.sin(state.clock.elapsedTime + idx) * 0.6 + idx * 0.45 - 1.1;
      child.rotation.x += 0.002;
      child.rotation.y += 0.003;
    });
  });

  return (
    <group ref={meshRef}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[2.6, i * 0.5 - 1, -0.8 + i * 0.3]}>
          <boxGeometry args={[0.35, 0.35, 0.35]} />
          <meshStandardMaterial color="#8b5cf6" emissive="#a78bfa" emissiveIntensity={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function ParticleLayer() {
  const pointsRef = useRef<THREE.Points>(null);
  const particles = useMemo(() => {
    const positions = new Float32Array(900);
    for (let i = 0; i < 300; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 9;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    return positions;
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.03;
  });

  return (
    <Points ref={pointsRef} positions={particles} stride={3}>
      <PointMaterial transparent color="#67e8f9" size={0.03} sizeAttenuation depthWrite={false} />
    </Points>
  );
}

export default function BlockchainHeroCanvas() {
  return (
    <div className="h-[320px] w-full rounded-2xl border border-cyan-300/20 glass neon-border md:h-[460px]">
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
        <ambientLight intensity={0.65} />
        <pointLight color="#22d3ee" position={[3, 4, 3]} intensity={45} />
        <pointLight color="#8b5cf6" position={[-3, -2, -3]} intensity={25} />
        <Stars radius={30} depth={60} count={1200} factor={2.1} saturation={0} fade speed={1.4} />
        <ParticleLayer />
        <Network />
        <FloatingBlocks />
        <OrbitControls autoRotate autoRotateSpeed={0.6} enableZoom={false} />
      </Canvas>
    </div>
  );
}

"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Line, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";
import type { FactorAsset } from "@/types/research";

type NetworkSceneProps = {
  assets: FactorAsset[];
};

function Nodes({ assets }: NetworkSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  const vectors = useMemo(
    () =>
      assets.map((asset, index) => {
        const angle = (index / assets.length) * Math.PI * 2;
        return {
          asset,
          position: [
            Math.cos(angle) * (2.1 + index * 0.15),
            Math.sin(angle * 1.2) * 1.4,
            Math.sin(angle) * 1.8,
          ] as [number, number, number],
          color: ["#2f9f87", "#f4b942", "#d96b4b", "#9cc26b", "#d47a8e"][
            index % 5
          ],
        };
      }),
    [assets],
  );

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.18;
      groupRef.current.rotation.x = Math.sin(Date.now() * 0.0002) * 0.12;
    }
  });

  return (
    <group ref={groupRef}>
      {vectors.map(({ asset, position, color }) => (
        <Float key={asset.asset} speed={2} rotationIntensity={0.35} floatIntensity={0.65}>
          <mesh position={position}>
            <sphereGeometry args={[0.17 + asset.model_score * 0.12, 32, 32]} />
            <meshStandardMaterial color={color} roughness={0.28} metalness={0.5} />
          </mesh>
          <Line
            points={[[0, 0, 0], position]}
            color={color}
            lineWidth={1.2}
            transparent
            opacity={0.7}
          />
        </Float>
      ))}
      <mesh>
        <icosahedronGeometry args={[0.78, 1]} />
        <meshStandardMaterial color="#f4f1ea" wireframe opacity={0.2} transparent />
      </mesh>
    </group>
  );
}

export function NetworkScene({ assets }: NetworkSceneProps) {
  return (
    <div className="panel h-[440px] w-full overflow-hidden">
      <Canvas camera={{ position: [0, 0, 6.5], fov: 42 }}>
        <color attach="background" args={["#111513"]} />
        <ambientLight intensity={1.2} />
        <directionalLight position={[4, 6, 8]} intensity={1.8} color="#f4b942" />
        <pointLight position={[-4, -2, -5]} intensity={1.4} color="#2f9f87" />
        <Stars radius={60} depth={24} count={1500} factor={3} fade />
        <Nodes assets={assets} />
        <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={0.55} />
      </Canvas>
    </div>
  );
}

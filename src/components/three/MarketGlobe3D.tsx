"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

const RADIUS = 1.6;

interface Territory {
  id: string;
  position: [number, number, number];
  color: string;
}

function latLngToVec3(lat: number, lng: number, radius: number): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}

function arcBetween(
  start: [number, number, number],
  end: [number, number, number],
  altitude: number
): [number, number, number][] {
  const vStart = new THREE.Vector3(...start);
  const vEnd = new THREE.Vector3(...end);
  const mid = vStart.clone().add(vEnd).multiplyScalar(0.5);
  mid.normalize().multiplyScalar(vStart.length() + altitude);
  const curve = new THREE.QuadraticBezierCurve3(vStart, mid, vEnd);
  return curve.getPoints(40).map((p) => [p.x, p.y, p.z]);
}

function Globe({ theme }: { theme: "light" | "dark" }) {
  const groupRef = useRef<THREE.Group>(null);
  const isDark = theme === "dark";

  const cobalt = isDark ? "#60a5fa" : "#1d4ed8";
  const sage = isDark ? "#4ade80" : "#15803d";
  const amber = isDark ? "#fbbf24" : "#b45309";
  const sphereColor = isDark ? "#2c2824" : "#f4efe6";
  const wireColor = isDark ? "#635b52" : "#c9bfae";

  const territories = useMemo<Territory[]>(() => {
    const coords: Array<[number, number, string]> = [
      [51.5, -0.1, sage],
      [40.7, -74.0, cobalt],
      [37.7, -122.4, cobalt],
      [52.5, 13.4, amber],
      [48.8, 2.3, cobalt],
      [1.35, 103.8, amber],
    ];
    return coords.map(([lat, lng, color], idx) => ({
      id: `territory-${idx}`,
      position: latLngToVec3(lat, lng, RADIUS + 0.025),
      color,
    }));
  }, [cobalt, sage, amber]);

  const arcs = useMemo(() => {
    const hub = territories[0].position;
    return territories.slice(1).map((t, i) => ({
      id: `arc-${i}`,
      points: arcBetween(hub, t.position, 0.35 + (i % 3) * 0.12),
    }));
  }, [territories]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.07;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[RADIUS, 96, 96]} />
        <meshStandardMaterial color={sphereColor} roughness={0.85} metalness={0} />
      </mesh>

      <mesh>
        <sphereGeometry args={[RADIUS + 0.004, 36, 18]} />
        <meshBasicMaterial color={wireColor} wireframe transparent opacity={isDark ? 0.32 : 0.22} />
      </mesh>

      {territories.map((t) => (
        <mesh key={t.id} position={t.position}>
          <sphereGeometry args={[0.042, 24, 24]} />
          <meshStandardMaterial color={t.color} roughness={0.4} metalness={0} />
        </mesh>
      ))}

      {arcs.map((arc) => (
        <Line key={arc.id} points={arc.points} color={cobalt} lineWidth={2} transparent opacity={0.9} />
      ))}
    </group>
  );
}

export default function MarketGlobe3D({ theme = "light" }: { theme?: "light" | "dark" }) {
  const isDark = theme === "dark";
  return (
    <div role="img" aria-label="Slowly rotating 3D globe showing active outreach territories" className="h-full w-full">
      <Canvas camera={{ position: [0, 0.5, 6.4], fov: 38 }} dpr={[1, 2]}>
        <ambientLight intensity={isDark ? 0.7 : 0.85} />
        <directionalLight position={[4, 5, 6]} intensity={isDark ? 1.2 : 1.1} color="#fff7ec" />
        <directionalLight position={[-5, -2, -3]} intensity={0.35} color="#e7ecf5" />
        <Globe theme={theme} />
        <OrbitControls enablePan={false} enableZoom={false} rotateSpeed={0.5} />
      </Canvas>
    </div>
  );
}

'use client';

import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, ContactShadows, OrbitControls, RoundedBox, Cylinder, Box, Torus, Grid } from '@react-three/drei';
import * as THREE from 'three';

interface ThreeSceneProps {
  selectedAsset: string | null;
  onSelect: (asset: string) => void;
}

// Professional CAD-like brushed steel
const baseMaterial = new THREE.MeshStandardMaterial({
  color: 'var(--orion-text-muted)',
  roughness: 0.4,
  metalness: 0.7,
});

// Subtle accents for structural parts
const createAccentMat = (color: string) => new THREE.MeshStandardMaterial({
  color: 'var(--orion-text-secondary)',
  roughness: 0.5,
  metalness: 0.8,
});

// Selected material: Vibrant painted metal (NOT pure emissive, so it retains shadows and reflections)
const createSelectedMat = (color: string) => new THREE.MeshStandardMaterial({
  color: color,
  roughness: 0.2,
  metalness: 0.5,
  emissive: color,
  emissiveIntensity: 0.15, // Low emissive so we don't lose the 3D shading
});

const colors = {
  wellhead: 'var(--orion-indigo)', // Sky blue
  pump: 'var(--orion-green)',     // Emerald
  pipeline: 'var(--orion-amber)', // Amber
  tank: 'var(--orion-data-violet)',     // Violet
};

const AssetContext = React.createContext({ isSelected: false, color: '#ffffff' });

function HighlightableGroup({ 
  name, position, children, isSelected, onClick, color 
}: { 
  name: string, position: [number, number, number], children: React.ReactNode, 
  isSelected: boolean, onClick: () => void, color: string 
}) {
  const groupRef = useRef<THREE.Group>(null);

  return (
    <AssetContext.Provider value={{ isSelected, color }}>
      <group 
        ref={groupRef} 
        position={position} 
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => document.body.style.cursor = 'pointer'}
        onPointerOut={() => document.body.style.cursor = 'auto'}
      >
        {children}
      </group>
    </AssetContext.Provider>
  );
}

// Helper to apply materials to standard Drei primitives
const SmartMesh = ({ children, isAccent, ...props }: any) => {
  const { isSelected, color } = React.useContext(AssetContext);
  
  // Memoize materials so we don't recreate them every frame
  const selectedMat = useMemo(() => createSelectedMat(color), [color]);
  const accentMat = useMemo(() => createAccentMat(color), [color]);

  return React.cloneElement(React.Children.only(children), {
    ...props,
    material: isSelected ? selectedMat : (isAccent ? accentMat : baseMaterial)
  });
};

function WellheadStructure(props: any) {
  return (
    <group {...props}>
      {/* Base Casing */}
      <SmartMesh><Cylinder args={[0.6, 0.6, 0.5, 32]} position={[0, -1.25, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh><Torus args={[0.6, 0.05, 16, 32]} position={[0, -1.0, 0]} rotation={[Math.PI/2, 0, 0]} castShadow /></SmartMesh>
      
      {/* Tubing Head */}
      <SmartMesh><Cylinder args={[0.5, 0.5, 0.8, 32]} position={[0, -0.6, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh><Torus args={[0.5, 0.05, 16, 32]} position={[0, -0.2, 0]} rotation={[Math.PI/2, 0, 0]} castShadow /></SmartMesh>
      
      {/* Lower Master Valve */}
      <SmartMesh isAccent><Box args={[0.7, 0.4, 0.7]} position={[0, 0, 0]} castShadow receiveShadow /></SmartMesh>
      
      {/* Flow Tee */}
      <SmartMesh><Cylinder args={[0.3, 0.3, 0.6, 32]} position={[0, 0.5, 0]} castShadow receiveShadow /></SmartMesh>
      
      {/* Wing Valves (Sides) */}
      <SmartMesh><Cylinder args={[0.2, 0.2, 1.2, 32]} position={[0.6, 0.5, 0]} rotation={[0, 0, Math.PI/2]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.25, 0.25, 0.1, 32]} position={[1.2, 0.5, 0]} rotation={[0, 0, Math.PI/2]} castShadow /></SmartMesh>
      
      {/* MISSING COMPONENT: Choke Valve Assembly (Attached to right wing valve) */}
      <SmartMesh isAccent><Box args={[0.4, 0.5, 0.4]} position={[1.45, 0.5, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh><Cylinder args={[0.05, 0.05, 0.3, 16]} position={[1.45, 0.8, 0]} castShadow /></SmartMesh>
      <SmartMesh isAccent><Torus args={[0.2, 0.04, 16, 32]} position={[1.45, 0.95, 0]} rotation={[Math.PI/2, 0, 0]} castShadow /></SmartMesh>
      {/* Flowline extending after Choke */}
      <SmartMesh><Cylinder args={[0.15, 0.15, 0.8, 32]} position={[2.05, 0.5, 0]} rotation={[0, 0, Math.PI/2]} castShadow receiveShadow /></SmartMesh>
      
      <SmartMesh><Cylinder args={[0.2, 0.2, 1.2, 32]} position={[-0.6, 0.5, 0]} rotation={[0, 0, Math.PI/2]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.25, 0.25, 0.1, 32]} position={[-1.2, 0.5, 0]} rotation={[0, 0, Math.PI/2]} castShadow /></SmartMesh>

      {/* Swab Valve (Top) */}
      <SmartMesh><Box args={[0.5, 0.5, 0.5]} position={[0, 1.0, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.1, 0.1, 0.4, 16]} position={[0, 1.4, 0]} castShadow /></SmartMesh>
      
      {/* Pressure Gauge */}
      <SmartMesh><Cylinder args={[0.2, 0.2, 0.05, 32]} position={[0, 1.6, 0]} rotation={[Math.PI/2, 0, 0]} castShadow /></SmartMesh>
    </group>
  );
}

function PumpStructure(props: any) {
  // Downhole Electrical Submersible Pump (ESP) assembly
  // Scaled down to fit the scene, presented vertically
  return (
    <group {...props} scale={0.5} position={[0, -1.2, 0]}>
      {/* Motor Section (Bottom) */}
      <SmartMesh><Cylinder args={[0.25, 0.25, 3, 32]} position={[0, 1.5, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.26, 0.26, 0.2, 32]} position={[0, 3.1, 0]} castShadow /></SmartMesh>
      
      {/* Seal / Protector Section */}
      <SmartMesh><Cylinder args={[0.25, 0.25, 1.5, 32]} position={[0, 4.0, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.26, 0.26, 0.2, 32]} position={[0, 4.75, 0]} castShadow /></SmartMesh>

      {/* Intake Section (with fluid entry ports) */}
      <SmartMesh><Cylinder args={[0.22, 0.22, 0.8, 32]} position={[0, 5.25, 0]} castShadow receiveShadow /></SmartMesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const angle = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.22, 5.25, Math.sin(angle) * 0.22]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[0.05, 0.4, 0.05]} />
            <meshStandardMaterial color="var(--orion-slate)" roughness={0.9} />
          </mesh>
        );
      })}
      <SmartMesh isAccent><Cylinder args={[0.26, 0.26, 0.2, 32]} position={[0, 5.75, 0]} castShadow /></SmartMesh>

      {/* Multi-stage Centrifugal Pump Section (Top) */}
      <SmartMesh><Cylinder args={[0.25, 0.25, 4, 32]} position={[0, 7.85, 0]} castShadow receiveShadow /></SmartMesh>
      {Array.from({ length: 15 }).map((_, i) => (
        <SmartMesh key={`rib-${i}`} isAccent>
          <Torus args={[0.25, 0.02, 8, 32]} position={[0, 6.05 + i * 0.25, 0]} rotation={[Math.PI/2, 0, 0]} castShadow />
        </SmartMesh>
      ))}

      {/* Discharge Head */}
      <SmartMesh isAccent><Cylinder args={[0.3, 0.25, 0.5, 32]} position={[0, 10.1, 0]} castShadow /></SmartMesh>
      <SmartMesh><Cylinder args={[0.15, 0.15, 2, 32]} position={[0, 11.35, 0]} castShadow receiveShadow /></SmartMesh>

      {/* Power Cable */}
      <SmartMesh isAccent><Cylinder args={[0.03, 0.03, 9, 16]} position={[0.28, 5.5, 0]} castShadow /></SmartMesh>
    </group>
  );
}

function TankStructure(props: any) {
  return (
    <group {...props}>
      {/* Foundation */}
      <SmartMesh><Cylinder args={[2.7, 2.7, 0.2, 64]} position={[0, -1.4, 0]} receiveShadow /></SmartMesh>
      
      {/* Main Tank Body */}
      <SmartMesh><Cylinder args={[2.5, 2.5, 3.5, 64]} position={[0, 0.45, 0]} castShadow receiveShadow /></SmartMesh>
      
      {/* Tank Roof (Conical) */}
      <SmartMesh><Cylinder args={[2.5, 2.5, 0.4, 64]} position={[0, 2.4, 0]} castShadow receiveShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.2, 2.5, 0.5, 64]} position={[0, 2.85, 0]} castShadow receiveShadow /></SmartMesh>
      
      {/* Roof Vent/Hatch */}
      <SmartMesh><Cylinder args={[0.3, 0.3, 0.2, 16]} position={[1.5, 3.0, 0]} castShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.35, 0.35, 0.05, 16]} position={[1.5, 3.1, 0]} castShadow /></SmartMesh>

      {/* Ribbing */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const x = Math.cos(angle) * 2.51;
        const z = Math.sin(angle) * 2.51;
        return (
          <SmartMesh key={i}>
            <Box args={[0.05, 3.5, 0.05]} position={[x, 0.45, z]} rotation={[0, -angle, 0]} castShadow />
          </SmartMesh>
        );
      })}
    </group>
  );
}

function PipelineStructure(props: any) {
  // A focused spool piece to represent the pipeline
  return (
    <group {...props} scale={1.5}>
      {/* Pipe Supports */}
      <SmartMesh><Box args={[0.4, 0.2, 0.4]} position={[-2, -1.1, 0]} receiveShadow /></SmartMesh>
      <SmartMesh><Box args={[0.4, 0.2, 0.4]} position={[2, -1.1, 0]} receiveShadow /></SmartMesh>
      
      {/* Main Flowline - lowered from -0.6 to -0.7 so its bottom (-1.0) touches the supports (-1.0) */}
      <SmartMesh><Cylinder args={[0.3, 0.3, 6, 32]} position={[0, -0.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow /></SmartMesh>
      
      {/* Flanges for detail */}
      <SmartMesh isAccent><Torus args={[0.4, 0.08, 16, 32]} position={[-2.8, -0.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.4, 0.4, 0.1, 32]} position={[-2.95, -0.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow /></SmartMesh>

      <SmartMesh isAccent><Torus args={[0.4, 0.08, 16, 32]} position={[2.8, -0.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow /></SmartMesh>
      <SmartMesh isAccent><Cylinder args={[0.4, 0.4, 0.1, 32]} position={[2.95, -0.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow /></SmartMesh>
    </group>
  );
}

export default function ThreeScene({ selectedAsset, onSelect }: ThreeSceneProps) {
  return (
    <Canvas camera={{ position: [10, 8, 10], fov: 35 }} shadows style={{ background: 'transparent' }}>
      <ambientLight intensity={0.4} color="#ffffff" />
      <directionalLight position={[10, 20, 5]} intensity={2.5} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} color="var(--orion-text-primary)" />
      <spotLight position={[-10, 15, 10]} intensity={1.5} color="var(--orion-indigo-light)" penumbra={1} castShadow />
      
      <Environment preset="night" />

      {/* Sci-fi / Industrial Grid Floor */}
      <Grid 
        infiniteGrid 
        fadeDistance={30} 
        sectionColor="var(--orion-text-secondary)" 
        cellColor="var(--orion-bg-app)" 
        position={[0, -1.51, 0]} 
        cellSize={1} 
        sectionSize={5} 
      />

      {/* Render ONLY the selected asset in the center of the viewer */}
      {selectedAsset === 'wellhead' && (
        <HighlightableGroup name="wellhead" position={[0, 0, 0]} isSelected={true} onClick={() => {}} color={colors.wellhead}>
          <WellheadStructure scale={1.5} />
        </HighlightableGroup>
      )}

      {selectedAsset === 'pump' && (
        <HighlightableGroup name="pump" position={[0, 0, 0]} isSelected={true} onClick={() => {}} color={colors.pump}>
          <PumpStructure scale={0.7} position={[0, -1, 0]} />
        </HighlightableGroup>
      )}

      {selectedAsset === 'tank' && (
        <HighlightableGroup name="tank" position={[0, 0, 0]} isSelected={true} onClick={() => {}} color={colors.tank}>
          <TankStructure scale={1.2} position={[0, -0.5, 0]} />
        </HighlightableGroup>
      )}

      {selectedAsset === 'pipeline' && (
        <HighlightableGroup name="pipeline" position={[0, 0, 0]} isSelected={true} onClick={() => {}} color={colors.pipeline}>
          <PipelineStructure />
        </HighlightableGroup>
      )}

      <ContactShadows position={[0, -1.5, 0]} opacity={0.8} scale={20} blur={2.5} far={4} color="var(--orion-bg-panel)" />

      <OrbitControls 
        makeDefault 
        autoRotate={false}
        autoRotateSpeed={0.5}
        minPolarAngle={0} 
        maxPolarAngle={Math.PI / 2 - 0.05} 
        enablePan={true}
        enableZoom={true}
        minDistance={5}
        maxDistance={30}
        target={[0, 1, 0]}
      />
    </Canvas>
  );
}

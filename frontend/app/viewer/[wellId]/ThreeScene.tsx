'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ContactShadows, Grid, useGLTF, Center, OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface ThreeSceneProps {
  selectedAsset: string | null;
  onSelect: (asset: string) => void;
}

// Helper to make models clickable
const getInteractionProps = (asset: string, onSelect: (asset: string) => void) => ({
  onClick: (e: any) => { e.stopPropagation(); onSelect(asset); },
  onPointerOver: (e: any) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; },
  onPointerOut: () => { document.body.style.cursor = 'auto'; }
});

function TankStructure({ onSelect, ...props }: any) {
  const { scene } = useGLTF('/models/cement_storage_tank_production_equipment.glb');
  const clonedScene = useMemo(() => scene.clone(), [scene]);
  return (
    <group {...props} {...getInteractionProps('tank', onSelect)}>
      <primitive object={clonedScene} />
    </group>
  );
}

function PipelineStructure({ onSelect, ...props }: any) {
  const { scene } = useGLTF('/models/industrial_pipes_pack.glb');
  const clonedScene = useMemo(() => scene.clone(), [scene]);
  return (
    <group {...props} {...getInteractionProps('pipeline', onSelect)}>
      <primitive object={clonedScene} />
    </group>
  );
}

function PumpStructure({ onSelect, ...props }: any) {
  const { scene } = useGLTF('/models/oil_pump_jack.glb');
  const clonedScene = useMemo(() => scene.clone(), [scene]);
  return (
    <group {...props} {...getInteractionProps('pump', onSelect)}>
      <primitive object={clonedScene} />
    </group>
  );
}

function WellheadStructure({ onSelect, ...props }: any) {
  const { scene } = useGLTF('/models/oil_wellhead_assembly.glb');
  const clonedScene = useMemo(() => scene.clone(), [scene]);
  return (
    <group {...props} {...getInteractionProps('wellhead', onSelect)}>
      <primitive object={clonedScene} />
    </group>
  );
}

useGLTF.preload('/models/cement_storage_tank_production_equipment.glb');
useGLTF.preload('/models/industrial_pipes_pack.glb');
useGLTF.preload('/models/oil_pump_jack.glb');
useGLTF.preload('/models/oil_wellhead_assembly.glb');

function CameraRig({ isIsolated }: { isIsolated: boolean }) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    if (isIsolated) {
      camera.position.set(0, 1.5, 12);
      if (controlsRef.current) controlsRef.current.target.set(0, 0, 0);
    } else {
      camera.position.set(0, 20, 25);
      if (controlsRef.current) controlsRef.current.target.set(0, 0, 0);
    }
  }, [isIsolated, camera]);

  return (
    <OrbitControls 
      ref={controlsRef}
      makeDefault 
      autoRotate={true}
      autoRotateSpeed={0.5}
      minPolarAngle={0} 
      maxPolarAngle={Math.PI / 2 - 0.05} 
      enablePan={true}
      enableZoom={true}
    />
  );
}

export default function ThreeScene({ selectedAsset, onSelect }: ThreeSceneProps) {
  const isIsolated = selectedAsset !== null;

  return (
    <Canvas shadows style={{ background: 'transparent' }}>
      <ambientLight intensity={0.8} color="#ffffff" />
      <directionalLight position={[10, 20, 5]} intensity={2.5} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} color="var(--orion-text-primary)" />
      <spotLight position={[-10, 15, 10]} intensity={1.5} color="var(--orion-indigo-light)" penumbra={1} castShadow />
      
      <Environment preset="city" />

      {/* Sci-fi / Industrial Grid Floor */}
      <Grid 
        infiniteGrid 
        fadeDistance={50} 
        sectionColor="var(--orion-text-secondary)" 
        cellColor="var(--orion-bg-app)" 
        position={[0, -1.51, 0]} 
        cellSize={1} 
        sectionSize={5} 
      />

      {/* Conditional Rendering based on Selection */}
      {!isIsolated ? (
        <group>
          {/* Overview Layout */}
          <WellheadStructure position={[-12, -0.5, 5]} scale={3} onSelect={onSelect} />
          <PumpStructure position={[12, -2.5, 5]} scale={3} onSelect={onSelect} />
          <PipelineStructure position={[0, -1.5, 8]} scale={0.002} onSelect={onSelect} />
          <TankStructure position={[0, -1.5, -15]} scale={0.04} onSelect={onSelect} />
        </group>
      ) : (
        <group>
          {/* Isolated Cinematic View - Horizontally Centered, Manually Scaled/Grounded */}
          {selectedAsset === 'wellhead' && (
            <Center disableY>
              <WellheadStructure position={[0, 0, 0]} scale={3.5} onSelect={onSelect} />
            </Center>
          )}
          {selectedAsset === 'pump' && (
            <Center disableY>
              <PumpStructure position={[0, -2.5, 0]} scale={3.5} onSelect={onSelect} />
            </Center>
          )}
          {selectedAsset === 'pipeline' && (
            <Center disableY>
              <PipelineStructure position={[0, -1.5, 0]} scale={0.008} onSelect={onSelect} />
            </Center>
          )}
          {selectedAsset === 'tank' && (
            <Center disableY>
              <TankStructure position={[0, -1.5, 0]} scale={0.04} onSelect={onSelect} />
            </Center>
          )}
        </group>
      )}

      <ContactShadows position={[0, -1.5, 0]} opacity={0.8} scale={60} blur={2.5} far={4} color="var(--orion-bg-panel)" />

      <CameraRig isIsolated={isIsolated} />
    </Canvas>
  );
}

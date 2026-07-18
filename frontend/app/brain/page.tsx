'use client';

import React from 'react';
import ChatBox from '../components/ChatBox';
import DashboardNav from '../components/DashboardNav';
import { useAuth } from '../../lib/auth';
import { useRouter } from 'next/navigation';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Center, Bounds } from '@react-three/drei';

function BrainModel() {
  const { scene } = useGLTF('/models/brain_point_cloud.glb');
  return (
    <Bounds fit clip observe margin={0.85}>
      <Center>
        <primitive object={scene} />
      </Center>
    </Bounds>
  );
}

useGLTF.preload('/models/brain_point_cloud.glb');

export default function BrainPage() {
  const { auth, loading, logout } = useAuth();
  const router = useRouter();

  if (loading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#051F20', color: '#94a3b8' }}>Loading Enterprise Brain...</div>;
  }

  if (!auth.token) {
    if (typeof window !== 'undefined') router.replace('/login');
    return null;
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', background: '#051F20', overflow: 'hidden' }}>
      {/* Sidebar Nav */}
      <DashboardNav isAdmin={auth.isAdmin || false} onLogout={logout} />

      {/* Main Content Area */}
      <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
        
        {/* 3D Background Canvas */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}>
          <Canvas camera={{ position: [0, 0, 10], fov: 45 }}>
            <ambientLight intensity={1.2} />
            <directionalLight position={[10, 10, 5]} intensity={2} color="#ffffff" />
            <spotLight position={[-10, 10, 10]} intensity={2} color="#10B981" />
            <spotLight position={[10, -10, -10]} intensity={1} color="#a5b4fc" />
            
            <BrainModel />
            
            <OrbitControls 
              makeDefault 
              autoRotate 
              autoRotateSpeed={0.8} 
              enableZoom={false} 
              enablePan={false} 
            />
          </Canvas>
        </div>

        {/* UI Overlay */}
        <div style={{
           position: 'relative', zIndex: 1, 
           display: 'flex', flexDirection: 'column', 
           alignItems: 'center', justifyContent: 'center',
           height: '100%', width: '100%', pointerEvents: 'none' // allow clicks to pass through to iframe where no UI
        }}>
          
          <div 
            style={{
             animation: 'fadeInUp 0.6s ease-out forwards',
             width: '100%', maxWidth: 750, height: '90%', pointerEvents: 'auto',
             background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.2) 0%, rgba(15, 23, 42, 0.4) 100%)',
             backdropFilter: 'blur(12px)',
             WebkitBackdropFilter: 'blur(12px)',
             borderRadius: 24, border: '1px solid rgba(255, 255, 255, 0.05)',
             boxShadow: '0 20px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
             display: 'flex', flexDirection: 'column',
             overflow: 'hidden'
          }}>
             {/* Header */}
             <div style={{ padding: '24px 32px', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', background: 'rgba(0,0,0,0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 12px #10B981' }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#10B981', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Live Connection</span>
                </div>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#fff', letterSpacing: '0.02em', background: 'linear-gradient(135deg, #fff 0%, #a5b4fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  Enterprise Brain
                </h1>
                <p style={{ margin: '6px 0 0', fontSize: 13, color: '#94a3b8', lineHeight: 1.5 }}>
                  Omniscient Mode · Unrestricted Access · Cross-Department Synthesis
                </p>
             </div>
             
             {/* Chat Area */}
             <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: 'transparent' }}>
               <ChatBox 
                 token={auth.token || ''} 
                 agentName="Omniscient AI" 
                 apiEndpoint="/brain/ask" 
                 hideHeader={true}
                 transparentMode={true}
               />
             </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}

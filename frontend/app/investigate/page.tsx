'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import DashboardNav from '../components/DashboardNav';
import { FlaskConical, Search, ArrowRight, Activity, Clock } from 'lucide-react';

export default function InvestigateHub() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  
  const [wellId, setWellId] = useState('');
  const [question, setQuestion] = useState('');
  
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('orion_token');
    const role = localStorage.getItem('orion_role');
    if (!t) {
      router.replace('/login');
      return;
    }
    setToken(t);
    setIsAdmin(role === 'executive_admin');

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/investigations?limit=10`, {
      headers: { Authorization: `Bearer ${t}` }
    })
      .then(res => res.json())
      .then(data => {
        setRecent(data.investigations || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [router]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wellId.trim() || !question.trim()) return;
    router.push(`/investigate/new?well=${encodeURIComponent(wellId)}&q=${encodeURIComponent(question)}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('orion_token');
    localStorage.removeItem('orion_role');
    router.replace('/login');
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', background: 'var(--orion-bg-app)', overflow: 'hidden' }}>
      <DashboardNav isAdmin={isAdmin} onLogout={handleLogout} />

      <main style={{ flex: 1, padding: '48px', overflowY: 'auto' }} className="orion-hero-bg">
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          {/* Header */}
          <header style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#F59E0B' }}>
                  <FlaskConical size={24} />
                </div>
                <div>
                  <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--orion-text-primary)', margin: 0, letterSpacing: '0.02em' }}>Risk Swarm</h1>
                  <p style={{ margin: 0, color: 'var(--orion-text-secondary)', fontSize: 14 }}>Multi-agent collaborative investigation and reasoning</p>
                </div>
              </div>
            </motion.div>
          </header>

          {/* New Investigation Form */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}
            style={{
              background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)',
              border: '1px solid var(--glass-border)', borderTopColor: 'var(--glass-border-top)', boxShadow: 'var(--glass-shadow)',
              borderRadius: 16, padding: '24px 32px'
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--orion-text-primary)', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={18} color="var(--orion-amber)" />
              New Investigation
            </h2>
            <form onSubmit={handleStart} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 200px' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--orion-text-muted)', marginBottom: 6, letterSpacing: '0.05em' }}>WELL ID</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 15/9-F-14" 
                    value={wellId} onChange={e => setWellId(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-input)', color: 'var(--orion-text-primary)' }}
                    required
                  />
                </div>
                <div style={{ flex: '2 1 400px' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--orion-text-muted)', marginBottom: 6, letterSpacing: '0.05em' }}>INVESTIGATION QUERY</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Why is the water cut increasing?" 
                    value={question} onChange={e => setQuestion(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--orion-border)', background: 'var(--orion-bg-input)', color: 'var(--orion-text-primary)' }}
                    required
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                <button 
                  type="submit" 
                  disabled={!wellId.trim() || !question.trim()}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 8, border: 'none',
                    background: (!wellId.trim() || !question.trim()) ? 'var(--orion-bg-input)' : 'linear-gradient(135deg, #F59E0B, #D97706)',
                    color: (!wellId.trim() || !question.trim()) ? 'var(--orion-text-muted)' : '#fff',
                    fontWeight: 600, cursor: (!wellId.trim() || !question.trim()) ? 'not-allowed' : 'pointer',
                    boxShadow: (!wellId.trim() || !question.trim()) ? 'none' : '0 4px 12px rgba(245, 158, 11, 0.3)',
                    transition: 'all 0.2s'
                  }}
                >
                  <Search size={16} />
                  Start Swarm Investigation
                </button>
              </div>
            </form>
          </motion.div>

          {/* Recent Investigations */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--orion-text-primary)', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={18} color="var(--orion-indigo-light)" />
              Recent Investigations
            </h2>
            
            {loading ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--orion-text-muted)', fontSize: 13 }}>Loading history...</div>
            ) : recent.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--orion-text-muted)', fontSize: 13, background: 'var(--glass-bg)', borderRadius: 16, border: '1px dashed var(--orion-border)' }}>
                No past investigations found. Start a new one above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {recent.map((inv, idx) => (
                  <motion.div 
                    key={inv.investigation_id}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: 0.2 + (idx * 0.05) }}
                    style={{
                      background: 'var(--glass-bg)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
                      border: '1px solid var(--glass-border)', borderRadius: 12, padding: 16,
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
                      transition: 'all 0.2s', cursor: 'pointer'
                    }}
                    onClick={() => router.push(`/investigate/${inv.investigation_id}`)}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--glass-bg-hover)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'var(--glass-bg)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#F59E0B', background: 'rgba(245, 158, 11, 0.1)', padding: '2px 8px', borderRadius: 4 }}>
                          {inv.well_id}
                        </span>
                        <span style={{ fontSize: 11, color: 'var(--orion-text-muted)' }}>
                          {new Date(inv.created_at).toLocaleString()}
                        </span>
                      </div>
                      <div style={{ fontSize: 14, color: 'var(--orion-text-primary)', fontWeight: 500 }}>
                        {inv.question}
                      </div>
                    </div>
                    <div style={{ color: 'var(--orion-indigo-light)' }}>
                      <ArrowRight size={18} />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

        </div>
      </main>
    </div>
  );
}

'use client';
import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { getInvestigations, Investigation } from '../../lib/api';

const ROLE_COLORS: Record<string, string> = {
  reservoir_engineer: 'var(--orion-data-teal)',
  production_engineer: 'var(--orion-data-blue)',
  drilling_engineer: 'var(--orion-data-violet)',
  hse_specialist: 'var(--orion-data-gold)',
  maintenance_planner: 'var(--orion-data-coral)',
  exploration_geologist: 'var(--orion-data-slate)',
  executive: 'var(--orion-accent)',
};

const ROLE_LABELS: Record<string, string> = {
  reservoir_engineer: 'Reservoir',
  production_engineer: 'Production',
  drilling_engineer: 'Drilling',
  hse_specialist: 'HSE',
  maintenance_planner: 'Maintenance',
  exploration_geologist: 'Exploration',
  executive: 'Executive',
};

export default function AgentActivityChart() {
  const [data, setData] = useState<{ role: string; count: number; rawRole: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('orion_token');
    if (!token) return;
    getInvestigations(token, 500).then((invs) => {
      const counts: Record<string, number> = {};
      Object.keys(ROLE_LABELS).forEach(r => counts[r] = 0);
      
      invs.forEach(inv => {
        if (inv.role_name) {
          counts[inv.role_name] = (counts[inv.role_name] || 0) + 1;
        }
      });

      const chartData = Object.keys(ROLE_LABELS).map(role => ({
        role: ROLE_LABELS[role],
        count: counts[role],
        rawRole: role,
      }));

      setData(chartData);
      setLoading(false);
    }).catch(err => {
      console.error('Failed to load agent activity:', err);
      setLoading(false);
    });
  }, []);

  return (
    <div style={{ background: 'var(--orion-bg-panel)', backdropFilter: 'blur(18px)', border: '1px solid var(--orion-border)', borderRadius: '12px', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px', boxShadow: 'var(--glass-shadow)', height: 280 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 }}>
        Agent Activity
      </div>
      {loading ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--orion-text-muted)', fontSize: 12 }}>Loading activity…</div>
      ) : (
        <div style={{ flex: 1, minHeight: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--orion-border-light)" vertical={false} />
              <XAxis 
                dataKey="role" 
                tick={{ fill: 'var(--orion-text-muted)', fontSize: 10, fontFamily: 'var(--orion-font-mono)' }} 
                tickLine={false} 
                axisLine={{ stroke: 'var(--orion-border)' }} 
              />
              <YAxis 
                tick={{ fill: 'var(--orion-text-muted)', fontSize: 10, fontFamily: 'var(--orion-font-mono)' }} 
                tickLine={false} 
                axisLine={false} 
                allowDecimals={false}
              />
              <Tooltip 
                cursor={{ fill: 'var(--orion-border-light)' }}
                contentStyle={{
                  background: 'var(--orion-bg-panel)',
                  border: '1px solid var(--orion-border)',
                  borderRadius: 8,
                  color: 'var(--orion-text-primary)',
                  fontSize: 12,
                  backdropFilter: 'blur(10px)',
                }}
                itemStyle={{ color: 'var(--orion-text-primary)', fontWeight: 700 }}
                formatter={(value: number) => [value, 'Investigations']}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={ROLE_COLORS[entry.rawRole] || 'var(--orion-data-slate)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

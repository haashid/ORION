'use client';
import React, { useEffect, useState } from 'react';
import { getWells, getInvestigations, Well, Investigation } from '../../lib/api';
import ConfidenceGauge from './ConfidenceGauge';
import { getVerdictMeta } from './VerdictBadge';

interface Props {
  token: string;
  selectedWell?: string;
  onSelectWell?: (wellId: string) => void;
}

export default function WellStatusGrid({ token, selectedWell, onSelectWell }: Props) {
  const [wells, setWells] = useState<Well[]>([]);
  const [investigations, setInvestigations] = useState<Investigation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getWells(token),
      getInvestigations(token, 200) // fetch enough to cover wells
    ]).then(([wData, iData]) => {
      setWells(wData);
      setInvestigations(iData);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [token]);

  if (loading) {
    return <div style={{ padding: '20px', color: 'var(--orion-text-muted)', fontSize: 13 }}>Loading asset status...</div>;
  }

  // Get latest investigation per well
  const latestByWell = new Map<string, Investigation>();
  // iData is sorted by created_at desc from the API, so we just iterate backwards to let newer overwrite, or iterate forwards and set if not exists
  for (const inv of investigations) {
    if (inv.well_id && !latestByWell.has(inv.well_id)) {
      latestByWell.set(inv.well_id, inv);
    }
  }

  return (
    <div className="telemetry-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 }}>
        Asset Status Overview
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
        {wells.map(w => {
          const inv = latestByWell.get(w.well_id);
          let verdictObj: any = null;
          if (inv?.verdict) {
            try { verdictObj = JSON.parse(inv.verdict); } catch (e) {}
          }
          const status = verdictObj?.status || null;
          const meta = getVerdictMeta(status);
          const isSelected = selectedWell === w.well_id;

          // Default state if no investigation
          const bg = status ? meta.bg : 'var(--orion-bg-card)';
          const border = status ? meta.border : 'var(--orion-border)';
          const color = status ? meta.color : 'var(--orion-text-muted)';
          
          return (
            <div 
              key={w.well_id}
              onClick={() => onSelectWell?.(w.well_id)}
              style={{
                background: bg,
                border: `1px solid ${border}`,
                borderRadius: 8,
                padding: '10px 12px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                transition: 'all 0.2s ease',
                boxShadow: isSelected ? `0 0 0 2px var(--orion-indigo), 0 4px 12px ${bg}` : 'none',
                opacity: (selectedWell && !isSelected) ? 0.6 : 1,
              }}
              title={inv ? `Last analyzed: ${inv.created_at}` : 'No investigations'}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--orion-text-primary)' }}>{w.well_id}</span>
                {status && <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />}
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
                {verdictObj?.physics_p50 ? (
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: 10, color: 'var(--orion-text-muted)', textTransform: 'uppercase' }}>P50</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color, fontFamily: 'var(--orion-font-mono)' }}>
                      {Math.round(verdictObj.physics_p50).toLocaleString()}
                    </span>
                  </div>
                ) : (
                  <div style={{ fontSize: 11, color: 'var(--orion-text-muted)', fontStyle: 'italic' }}>Pending</div>
                )}
                
                {inv?.confidence_score != null && (
                  <ConfidenceGauge score={inv.confidence_score} size={22} showLabel={false} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

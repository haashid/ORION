'use client';

import React, { useEffect, useState } from 'react';
import { ComposedChart, Line, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, ReferenceDot } from 'recharts';
import { useInvestigation } from './InvestigationContext';
import StrataEmptyState from './StrataEmptyState';
import Skeleton from './Skeleton';
import { getVerdictMeta } from './VerdictBadge';

interface ProductionRecord {
  date: string;
  oil_rate_bbl_day: number | null;
  water_cut_pct: number | null;
  gas_rate_mscf_day: number | null;
}

interface ProductionChartProps {
  token: string;
  wellId?: string;
}

const CustomVerdictLabel = (props: any) => {
  const { x, y, value, meta } = props;
  if (!x || !y) return null;
  return (
    <g transform={`translate(${x},${y - 20})`}>
      <rect 
        x={-40} y={-12} width={80} height={24} rx={12} 
        fill={meta.bg} stroke={meta.border} strokeWidth={1} 
      />
      <text 
        x={0} y={4} textAnchor="middle" 
        fill={meta.color} fontSize={10} fontWeight={700} fontFamily="var(--orion-font-mono)"
      >
        {meta.label}
      </text>
    </g>
  );
};

export default function ProductionChart({ token, wellId: propWellId }: ProductionChartProps) {
  const { state } = useInvestigation();
  const activeWellId = propWellId || state.wellId;
  const [data, setData] = useState<ProductionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeMetric, setActiveMetric] = useState<'oil' | 'water' | 'gas'>('oil');

  useEffect(() => {
    if (!activeWellId || !token) {
      setData([]);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/history/${encodeURIComponent(activeWellId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setData(d.history || []);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, [activeWellId, token]);

  if (!activeWellId) {
    return (
      <StrataEmptyState
        accent="Production history"
        title="No well selected"
        body="Start an investigation or enter a well ID to load measured production history."
      />
    );
  }

  const METRIC_CONFIG = {
    oil: { key: 'oil_rate_bbl_day', label: 'Oil Rate (bbl/day)', color: 'var(--orion-data-teal)' },
    water: { key: 'water_cut_pct', label: 'Water Cut (%)', color: 'var(--orion-data-violet)' },
    gas: { key: 'gas_rate_mscf_day', label: 'Gas Rate (Mscf/day)', color: 'var(--orion-data-blue)' },
  };

  const metric = METRIC_CONFIG[activeMetric];

  let chartData: any[] = data
    .filter((r) => r[metric.key as keyof ProductionRecord] != null)
    .map((r) => ({
      date: r.date?.slice(0, 7) ?? '',
      value: r[metric.key as keyof ProductionRecord] as number,
    }));

  let verdictMeta: any = null;
  let verdictAnchorDate: string | null = null;
  let verdictP50 = 0;

  if (state.verdict && chartData.length > 0) {
    let v: any = state.verdict;
    if (typeof v === 'string') {
      try { v = JSON.parse(v); } catch(e) {}
    }
    if (v && v.physics_p50) {
      verdictMeta = getVerdictMeta(v.status);
      verdictP50 = v.physics_p50;
      const lastRecord = chartData[chartData.length - 1];
      
      // Connect historical line to forecast
      lastRecord.p50 = lastRecord.value;
      lastRecord.pBand = [lastRecord.value, lastRecord.value];

      for (let i = 1; i <= 6; i++) {
        const [y, m] = lastRecord.date.split('-');
        let nextM = parseInt(m) + i;
        let nextY = parseInt(y);
        while (nextM > 12) { nextM -= 12; nextY++; }
        const nextDateStr = `${nextY}-${nextM.toString().padStart(2, '0')}`;
        
        const isEnd = i === 4; // Arbitrary point for the badge
        if (isEnd) verdictAnchorDate = nextDateStr;

        chartData.push({
          date: nextDateStr,
          p50: v.physics_p50,
          pBand: [v.physics_p90, v.physics_p10],
          isForecast: true
        });
      }
    }
  }

  return (
    <div className="telemetry-panel" style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleRow}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={styles.headerTitle}>Production Chart</span>
            <span style={styles.wellBadge}>{activeWellId}</span>
          </div>
          <div style={styles.panelActions}>
            <button className="action-btn" data-tooltip="Export Data">📥</button>
            <button className="action-btn" data-tooltip="Fullscreen">⛶</button>
          </div>
        </div>
        <div style={styles.metricTabs}>
          {(Object.keys(METRIC_CONFIG) as Array<'oil' | 'water' | 'gas'>).map((m) => (
            <button
              key={m}
              id={`metric-tab-${m}`}
              style={{
                ...styles.metricTab,
                background: activeMetric === m ? METRIC_CONFIG[m].color : 'transparent',
                color: activeMetric === m ? 'var(--orion-midnight)' : 'var(--orion-text-muted)',
                border: `1px solid ${activeMetric === m ? METRIC_CONFIG[m].color : 'var(--orion-border-mid)'}`,
              }}
              onClick={() => setActiveMetric(m)}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Skeleton height={20} width="40%" />
          <Skeleton height={250} />
          <div style={{ display: 'flex', gap: 12 }}>
            <Skeleton height={12} width="20%" />
            <Skeleton height={12} width="20%" />
          </div>
        </div>
      )}

      {error && (
        <div style={styles.errorBox}>⚠ {error}</div>
      )}

      {!loading && !error && chartData.length === 0 && (
        <div style={styles.noData}>No production data for {activeWellId}</div>
      )}

      {!loading && !error && chartData.length > 0 && (
        <div style={styles.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 20, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--orion-data-gold)" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="var(--orion-data-gold)" stopOpacity={0.05}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--orion-border-light)" />
              <XAxis
                dataKey="date"
                tick={{ fill: 'var(--orion-text-muted)', fontSize: 10, fontFamily: 'var(--orion-font-mono)' }}
                tickLine={false}
                axisLine={{ stroke: 'var(--orion-border)' }}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: 'var(--orion-text-muted)', fontSize: 10, fontFamily: 'var(--orion-font-mono)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'var(--orion-bg-panel)',
                  border: '1px solid var(--orion-border)',
                  borderRadius: 8,
                  color: 'var(--orion-text-primary)',
                  fontSize: 12,
                  backdropFilter: 'blur(10px)',
                }}
                labelStyle={{ color: 'var(--orion-text-secondary)', marginBottom: 4 }}
                formatter={(value: any, name: string) => {
                  if (name === 'pBand') return [Array.isArray(value) ? `${value[0].toFixed(1)} - ${value[1].toFixed(1)}` : value, 'P90-P10 Band'];
                  if (name === 'p50') return [Number(value).toFixed(1), 'Forecast P50'];
                  return [Number(value).toFixed(1), metric.label];
                }}
              />
              
              <Area 
                type="monotone" 
                dataKey="pBand" 
                stroke="none" 
                fill="url(#colorBand)" 
                isAnimationActive={false}
              />
              
              <Line
                type="monotone"
                dataKey="p50"
                stroke="var(--orion-data-gold)"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />

              <Line
                type="monotone"
                dataKey="value"
                stroke={metric.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: metric.color }}
              />

              {verdictAnchorDate && (
                <ReferenceLine 
                  x={verdictAnchorDate} 
                  stroke={verdictMeta.color} 
                  strokeDasharray="3 3" 
                  opacity={0.5} 
                />
              )}
              {verdictAnchorDate && (
                <ReferenceDot 
                  x={verdictAnchorDate} 
                  y={verdictP50} 
                  r={4} 
                  fill={verdictMeta.color} 
                  stroke="var(--orion-midnight)" 
                  strokeWidth={2} 
                />
              )}
              {verdictAnchorDate && (
                <ReferenceDot 
                  x={verdictAnchorDate} 
                  y={verdictP50} 
                  r={0}
                  shape={<CustomVerdictLabel meta={verdictMeta} />}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', gap: 10 },
  header: { display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 },
  titleRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontWeight: 700, fontSize: 13, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 },
  wellBadge: { fontSize: 11, background: 'rgba(245,158,11,0.15)', color: '#fcd34d', borderRadius: 4, padding: '2px 8px' },
  panelActions: { display: 'flex', gap: 4 },
  metricTabs: { display: 'flex', gap: 6 },
  metricTab: { fontSize: 11, fontWeight: 600, borderRadius: 4, padding: '4px 12px', cursor: 'pointer', transition: 'all 0.15s' },
  chartWrap: { flex: 1, minHeight: 0 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, opacity: 0.5 },
  emptyIcon: { fontSize: 36 },
  emptyText: { color: 'var(--orion-text-muted)', fontSize: 13, textAlign: 'center' },
  loading: { color: 'var(--orion-text-muted)', fontSize: 13, padding: '20px 0', textAlign: 'center' },
  noData: { color: 'var(--orion-text-muted)', fontSize: 13, padding: '20px 0', textAlign: 'center' },
  errorBox: { background: 'var(--orion-red-dim)', borderRadius: 6, padding: '8px 12px', color: 'var(--orion-red)', fontSize: 13 },
};

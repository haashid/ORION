'use client';

import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';
import { useInvestigation } from './InvestigationContext';

interface ProductionRecord {
  date: string;
  oil_rate_bbl_day: number | null;
  water_cut_pct: number | null;
  gas_rate_mscf_day: number | null;
}

interface ProductionChartProps {
  token: string;
}

export default function ProductionChart({ token }: ProductionChartProps) {
  const { state } = useInvestigation();
  const wellId = state.wellId;
  const [data, setData] = useState<ProductionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeMetric, setActiveMetric] = useState<'oil' | 'water' | 'gas'>('oil');

  useEffect(() => {
    if (!wellId || !token) {
      setData([]);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`http://localhost:8080/api/v1/history/${encodeURIComponent(wellId)}`, {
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
  }, [wellId, token]);

  if (!wellId) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyIcon}>📊</div>
        <p style={styles.emptyText}>Select a well or start an investigation to see production history</p>
      </div>
    );
  }

  const METRIC_CONFIG = {
    oil: { key: 'oil_rate_bbl_day', label: 'Oil Rate (bbl/day)', color: '#f59e0b' },
    water: { key: 'water_cut_pct', label: 'Water Cut (%)', color: '#60a5fa' },
    gas: { key: 'gas_rate_mscf_day', label: 'Gas Rate (Mscf/day)', color: '#a78bfa' },
  };

  const metric = METRIC_CONFIG[activeMetric];

  const chartData = data
    .filter((r) => r[metric.key as keyof ProductionRecord] != null)
    .map((r) => ({
      date: r.date?.slice(0, 7) ?? '',
      value: r[metric.key as keyof ProductionRecord] as number,
    }));

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <div style={styles.titleRow}>
          <span style={styles.headerTitle}>Production Chart</span>
          <span style={styles.wellBadge}>{wellId}</span>
        </div>
        <div style={styles.metricTabs}>
          {(Object.keys(METRIC_CONFIG) as Array<'oil' | 'water' | 'gas'>).map((m) => (
            <button
              key={m}
              id={`metric-tab-${m}`}
              style={{
                ...styles.metricTab,
                background: activeMetric === m ? METRIC_CONFIG[m].color : 'transparent',
                color: activeMetric === m ? '#0f172a' : '#94a3b8',
                border: `1px solid ${activeMetric === m ? METRIC_CONFIG[m].color : 'rgba(51,65,85,0.4)'}`,
              }}
              onClick={() => setActiveMetric(m)}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div style={styles.loading}>Loading production data…</div>
      )}

      {error && (
        <div style={styles.errorBox}>⚠ {error}</div>
      )}

      {!loading && !error && chartData.length === 0 && (
        <div style={styles.noData}>No production data for {wellId}</div>
      )}

      {!loading && !error && chartData.length > 0 && (
        <div style={styles.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(51,65,85,0.4)" />
              <XAxis
                dataKey="date"
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickLine={false}
                axisLine={{ stroke: 'rgba(51,65,85,0.4)' }}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'rgba(15,23,42,0.95)',
                  border: '1px solid rgba(51,65,85,0.6)',
                  borderRadius: 8,
                  color: '#e2e8f0',
                  fontSize: 12,
                }}
                labelStyle={{ color: '#94a3b8', marginBottom: 4 }}
                formatter={(value: number) => [`${value.toFixed(1)}`, metric.label]}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke={metric.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: metric.color }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', gap: 10 },
  header: { display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 },
  titleRow: { display: 'flex', alignItems: 'center', gap: 10 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: 1 },
  wellBadge: { fontSize: 11, background: 'rgba(245,158,11,0.15)', color: '#fcd34d', borderRadius: 4, padding: '2px 8px' },
  metricTabs: { display: 'flex', gap: 6 },
  metricTab: { fontSize: 11, fontWeight: 600, borderRadius: 4, padding: '4px 12px', cursor: 'pointer', transition: 'all 0.15s' },
  chartWrap: { flex: 1, minHeight: 0 },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 12, opacity: 0.5 },
  emptyIcon: { fontSize: 36 },
  emptyText: { color: '#94a3b8', fontSize: 13, textAlign: 'center' },
  loading: { color: '#64748b', fontSize: 13, padding: '20px 0', textAlign: 'center' },
  noData: { color: '#64748b', fontSize: 13, padding: '20px 0', textAlign: 'center' },
  errorBox: { background: 'rgba(239,68,68,0.1)', borderRadius: 6, padding: '8px 12px', color: '#fca5a5', fontSize: 13 },
};

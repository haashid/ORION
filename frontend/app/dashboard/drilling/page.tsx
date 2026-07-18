'use client';
import OtherDashboardTemplate from '../../components/OtherDashboardTemplate';
import { Drill, Zap, AlertOctagon, CheckSquare } from 'lucide-react';

export default function DrillingDashboard() {
  return (
    <OtherDashboardTemplate
      agentName="Drilling Intelligence Agent"
      accentColor="#7A5FBF"
      metrics={[
        { label: 'Active Rigs', value: '7', sub: '2 in critical phase', icon: Drill },
        { label: 'Avg ROP', value: '18.4 m/hr', sub: '+6% this week', icon: Zap },
        { label: 'NPT (This Month)', value: '4.2%', sub: 'Target: <5%', icon: AlertOctagon },
        { label: 'Well Completions (QTD)', value: '11', sub: '3 ahead of plan', icon: CheckSquare },
      ]}
    />
  );
}

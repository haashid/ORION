'use client';
import OtherDashboardTemplate from '../../components/OtherDashboardTemplate';
import { AlertTriangle, ClipboardList, Eye, CheckCircle2 } from 'lucide-react';

export default function HSEDashboard() {
  return (
    <OtherDashboardTemplate
      agentName="HSE & Environmental Intelligence Agent"
      accentColor="#E27D60"
      metrics={[
        { label: 'Safety Incidents (30d)', value: '3', sub: '↓ 40% vs last month', icon: AlertTriangle },
        { label: 'Open Corrective Actions', value: '12', sub: '4 high priority', icon: ClipboardList },
        { label: 'Drone Inspections', value: '47', sub: 'This quarter', icon: Eye },
        { label: 'HAZOP Reviews', value: '98.7%', sub: 'Compliance rate', icon: CheckCircle2 },
      ]}
    />
  );
}

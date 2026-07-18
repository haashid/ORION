'use client';
import OtherDashboardTemplate from '../../components/OtherDashboardTemplate';
import { Wrench, AlertTriangle, TrendingDown, Clock } from 'lucide-react';

export default function MaintenanceDashboard() {
  return (
    <OtherDashboardTemplate
      agentName="Maintenance Intelligence Agent"
      accentColor="#6B7A78"
      metrics={[
        { label: 'Equipment Items', value: '1,247', sub: '23 flagged for review', icon: Wrench },
        { label: 'Critical Alerts', value: '4', sub: 'Escalated this week', icon: AlertTriangle },
        { label: 'Predicted Failures (30d)', value: '11', sub: 'With >85% confidence', icon: TrendingDown },
        { label: 'Avg MTTR', value: '6.2 hr', sub: 'Target: <8 hr', icon: Clock },
      ]}
    />
  );
}

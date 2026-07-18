'use client';
import OtherDashboardTemplate from '../../components/OtherDashboardTemplate';
import AgentActivityChart from '../../components/AgentActivityChart';
import { TrendingUp, DollarSign, BarChart3, Target } from 'lucide-react';

export default function ExecutiveDashboard() {
  return (
    <OtherDashboardTemplate
      agentName="Executive Intelligence Agent"
      accentColor="#3E7CB1"
      metrics={[
        { label: 'Production (BOE/day)', value: '87,400', sub: '+2.1% vs plan', icon: TrendingUp },
        { label: 'OPEX ($/BOE)', value: '$14.20', sub: '↓ $0.80 this quarter', icon: DollarSign },
        { label: 'Reserve Replacement', value: '112%', sub: 'RRR — above 100% target', icon: BarChart3 },
        { label: 'HSSE KPI Score', value: '94.7', sub: 'Excellent performance', icon: Target },
      ]}
    >
      <AgentActivityChart />
    </OtherDashboardTemplate>
  );
}

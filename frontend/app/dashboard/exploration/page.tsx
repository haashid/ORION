'use client';
import OtherDashboardTemplate from '../../components/OtherDashboardTemplate';
import { Map, Radio, Cylinder, BarChart2 } from 'lucide-react';

export default function ExplorationDashboard() {
  return (
    <OtherDashboardTemplate
      agentName="Exploration Intelligence Agent"
      accentColor="#2E9E8F"
      metrics={[
        { label: 'Prospects Identified', value: '23', sub: '8 high-confidence', icon: Map },
        { label: 'Seismic Coverage', value: '4,200 km²', sub: 'Block A & B', icon: Radio },
        { label: 'Exploration Wells (YTD)', value: '6', sub: '2 discoveries', icon: Cylinder },
        { label: 'Resource Estimate', value: '1.2 Bbbl', sub: 'P50 prospective', icon: BarChart2 },
      ]}
    />
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import { PartialDashboardTemplate, PartialDashboardConfig } from '../PartialDashboardTemplate';

export default function PersonalCopilotPage() {
  const [config, setConfig] = useState<PartialDashboardConfig | null>(null);

  useEffect(() => {
    // Read the role from local storage, defaulting to reservoir_engineer
    const role = localStorage.getItem('orion_role') || 'reservoir_engineer';
    
    let c: PartialDashboardConfig;
    switch (role) {
      case 'production_engineer':
        c = {
          agentName: 'Production Optimization Agent',
          roleAccent: '#D9A441', // Gold
          accessibleData: ['Production Logs', 'Well Tests', 'Sensors'],
          availableTools: ['Arps Analysis', 'Nodal Analysis'],
        };
        break;
      case 'reservoir_engineer':
        c = {
          agentName: 'Reservoir Intelligence Agent',
          roleAccent: '#3E7CB1', // Blue
          accessibleData: ['Simulation Models', 'Core Samples', 'PVT Data'],
          availableTools: ['Material Balance', 'Monte Carlo'],
        };
        break;
      case 'hse_officer':
        c = {
          agentName: 'HSE & Environmental Intelligence Agent',
          roleAccent: '#8EB69B', // Green
          accessibleData: ['Safety Manuals', 'Drone Feeds', 'Incident Reports'],
          availableTools: ['HAZOP Checker', 'Compliance Verify'],
        };
        break;
      case 'drilling_engineer':
        c = {
          agentName: 'Drilling Optimization Agent',
          roleAccent: '#E4572E', // Orange
          accessibleData: ['Drilling Logs', 'Mud Reports', 'Geomechanics'],
          availableTools: ['BHA Optimization', 'ROP Predictor'],
        };
        break;
      case 'maintenance_engineer':
        c = {
          agentName: 'Maintenance & Reliability Agent',
          roleAccent: '#8B5CF6', // Purple
          accessibleData: ['Work Orders', 'Equipment Manuals', 'Vibration Logs'],
          availableTools: ['Failure Prediction', 'Spares Lookup'],
        };
        break;
      case 'exploration_geologist':
        c = {
          agentName: 'Exploration Copilot',
          roleAccent: '#10B981', // Emerald
          accessibleData: ['Seismic Volumes', 'Well Logs', 'Basin Models'],
          availableTools: ['Stratigraphic Correlation', 'Seismic Inversion'],
        };
        break;
      default:
        // Fallback for an unknown or generic role
        c = {
          agentName: 'Personal Intelligence Copilot',
          roleAccent: '#94a3b8', // Slate
          accessibleData: ['General Domain Knowledge'],
          availableTools: ['Enterprise Search'],
        };
    }
    setConfig(c);
  }, []);

  if (!config) return null;

  return <PartialDashboardTemplate config={config} />;
}

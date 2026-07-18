/**
 * frontend/lib/auth.ts
 * Auth state management: localStorage token storage, role routing.
 */
'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { login as apiLogin } from './api';

// ── Role → dashboard route map ─────────────────────────────────────────────

export const ROLE_DASHBOARD: Record<string, string> = {
  reservoir_engineer:        '/dashboard/reservoir',
  reservoir_engineer_admin:  '/dashboard/reservoir',
  production_engineer:       '/dashboard/production',
  production_engineer_admin: '/dashboard/production',
  exploration_geologist:     '/dashboard/exploration',
  exploration_geologist_admin: '/dashboard/exploration',
  drilling_engineer:         '/dashboard/drilling',
  drilling_engineer_admin:   '/dashboard/drilling',
  maintenance_engineer:      '/dashboard/maintenance',
  maintenance_engineer_admin:'/dashboard/maintenance',
  hse_officer:               '/dashboard/hse',
  hse_officer_admin:         '/dashboard/hse',
  asset_manager:             '/dashboard/executive',
  asset_manager_admin:       '/dashboard/executive',
  orion_admin:               '/dashboard/executive',
};

// ── Role display names ─────────────────────────────────────────────────────

export const ROLE_DISPLAY: Record<string, string> = {
  reservoir_engineer:     'Reservoir Engineer',
  production_engineer:    'Production Engineer',
  exploration_geologist:  'Exploration Geologist',
  drilling_engineer:      'Drilling Engineer',
  maintenance_engineer:   'Maintenance Engineer',
  hse_officer:            'HSE Officer',
  asset_manager:          'Asset Manager / Executive',
  orion_admin:            'ORION Administrator',
};

export function getRoleDisplay(role: string): string {
  // Handle _admin variants
  const base = role.replace(/_admin$/, '');
  return ROLE_DISPLAY[base] ?? ROLE_DISPLAY[role] ?? role;
}

// ── Roles with full Command Center (Reservoir + Production only) ───────────

export const FULLY_LIVE_ROLES = new Set([
  'reservoir_engineer',
  'reservoir_engineer_admin',
  'production_engineer',
  'production_engineer_admin',
]);

export function isFullyLive(role: string): boolean {
  return FULLY_LIVE_ROLES.has(role);
}

// ── Auth hook ──────────────────────────────────────────────────────────────

export interface AuthState {
  token: string | null;
  role: string | null;
  isAdmin: boolean;
  username: string | null;
  isAuthenticated: boolean;
}

const INITIAL_AUTH: AuthState = {
  token: null,
  role: null,
  isAdmin: false,
  username: null,
  isAuthenticated: false,
};

export function useAuth() {
  const router = useRouter();
  const [auth, setAuth] = useState<AuthState>(INITIAL_AUTH);
  const [loading, setLoading] = useState(true);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('orion_token');
    const role = localStorage.getItem('orion_role');
    const isAdmin = localStorage.getItem('orion_is_admin') === 'true';
    const username = localStorage.getItem('orion_username');
    if (token && role) {
      setAuth({ token, role, isAdmin, username, isAuthenticated: true });
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const resp = await apiLogin(username, password);
    localStorage.setItem('orion_token', resp.access_token);
    localStorage.setItem('orion_role', resp.role);
    localStorage.setItem('orion_is_admin', String(resp.is_admin));
    localStorage.setItem('orion_username', username);
    setAuth({
      token: resp.access_token,
      role: resp.role,
      isAdmin: resp.is_admin,
      username,
      isAuthenticated: true,
    });
    return resp;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('orion_token');
    localStorage.removeItem('orion_role');
    localStorage.removeItem('orion_is_admin');
    localStorage.removeItem('orion_username');
    setAuth(INITIAL_AUTH);
    router.push('/login');
  }, [router]);

  const requireAuth = useCallback(() => {
    if (!loading && !auth.isAuthenticated) {
      router.replace('/login');
    }
  }, [loading, auth.isAuthenticated, router]);

  return { auth, login, logout, requireAuth, loading };
}

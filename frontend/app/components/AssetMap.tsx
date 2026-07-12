'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useInvestigation } from './InvestigationContext';

interface Asset {
  well_id: string;
  field_name: string | null;
  well_type: string | null;
  latitude: number | null;
  longitude: number | null;
  drone_finding: {
    finding_type: string;
    confidence: number;
    finding_id: number;
  } | null;
}

const FINDING_COLORS: Record<string, string> = {
  corrosion: '#ef4444',
  flare_stack_anomaly: '#f97316',
  normal_equipment_condition: '#22c55e',
  default: '#94a3b8',
};

// Volve field center for initial camera position
const VOLVE_CENTER = { lat: 58.4, lon: 1.9, height: 80000 };

interface AssetMapProps {
  token: string;
}

export default function AssetMap({ token }: AssetMapProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const cesiumViewerRef = useRef<unknown>(null);
  const entitiesRef = useRef<Map<string, unknown>>(new Map());
  const [assets, setAssets] = useState<Asset[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [selectedWell, setSelectedWell] = useState<string | null>(null);
  const { state } = useInvestigation();

  // Load assets from backend
  useEffect(() => {
    if (!token) return;
    fetch('http://localhost:8080/api/v1/assets', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setAssets(d.assets || []))
      .catch(() => {});
  }, [token]);

  // Initialize CesiumJS
  useEffect(() => {
    if (!viewerRef.current || cesiumViewerRef.current) return;
    // Cesium requires window.Cesium — loaded via script tag in layout.tsx
    // or next.config.js webpack alias
    if (typeof window === 'undefined' || !(window as unknown as Record<string, unknown>).Cesium) {
      // Fallback: render a static SVG map if Cesium is not loaded
      setMapReady(false);
      return;
    }

    const Cesium = (window as any).Cesium;
    (Cesium.Ion as any).defaultAccessToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJkZWZhdWx0IiwiaWF0IjoxNjAwMDAwMDAwfQ.placeholder';

    try {
      const viewer = new (Cesium.Viewer as any)(viewerRef.current, {
        terrainProvider: new (Cesium.EllipsoidTerrainProvider as any)(),
        baseLayerPicker: false,
        navigationHelpButton: false,
        homeButton: false,
        sceneModePicker: false,
        geocoder: false,
        fullscreenButton: false,
        animation: false,
        timeline: false,
        infoBox: false,
        selectionIndicator: false,
        shadows: false,
        shouldAnimate: false,
      });

      // Style scene
      (viewer as Record<string, unknown>).scene;
      cesiumViewerRef.current = viewer;

      // Fly to Volve field
      const camera = (viewer as Record<string, any>).camera;
      if (camera && typeof camera.flyTo === 'function') {
        camera.flyTo({
          destination: (Cesium.Cartesian3 as any).fromDegrees(VOLVE_CENTER.lon, VOLVE_CENTER.lat, VOLVE_CENTER.height),
          duration: 2,
        });
      }

      setMapReady(true);
    } catch {
      setMapReady(false);
    }

    return () => {
      if (cesiumViewerRef.current) {
        (cesiumViewerRef.current as Record<string, () => void>).destroy?.();
        cesiumViewerRef.current = null;
      }
    };
  }, []);

  // Add/update entity markers when assets or viewer are ready
  useEffect(() => {
    if (!mapReady || !cesiumViewerRef.current || assets.length === 0) return;
    const Cesium = (window as unknown as Record<string, unknown>).Cesium as Record<string, unknown>;
    const viewer = cesiumViewerRef.current as Record<string, unknown>;
    const entities = viewer.entities as Record<string, unknown>;

    assets.forEach((asset) => {
      if (asset.latitude == null || asset.longitude == null) return;
      const color = FINDING_COLORS[asset.drone_finding?.finding_type || ''] || FINDING_COLORS.default;
      const cesiumColor = (Cesium.Color as any).fromCssColorString(color);

      const id = `well-${asset.well_id}`;
      if (entitiesRef.current.has(id)) return;

      const entity = (entities as any).add({
        id,
        name: asset.well_id,
        position: (Cesium.Cartesian3 as any).fromDegrees(asset.longitude, asset.latitude),
        point: {
          pixelSize: 12,
          color: cesiumColor,
          outlineColor: (Cesium.Color as any).WHITE,
          outlineWidth: 2,
          heightReference: (Cesium.HeightReference as any).CLAMP_TO_GROUND,
        },
        label: {
          text: asset.well_id,
          font: '11px sans-serif',
          fillColor: (Cesium.Color as any).WHITE,
          style: (Cesium.LabelStyle as any).FILL_AND_OUTLINE,
          outlineWidth: 2,
          verticalOrigin: (Cesium.VerticalOrigin as any).BOTTOM,
          pixelOffset: new (Cesium.Cartesian2 as any)(0, -16),
          distanceDisplayCondition: new (Cesium.DistanceDisplayCondition as any)(0, 500000),
        },
      });
      entitiesRef.current.set(id, entity);
    });
  }, [mapReady, assets]);

  // Mission Control fly-to: when investigation references a well_id
  const flyToWell = (wellId: string) => {
    if (!cesiumViewerRef.current || !mapReady) return;
    const asset = assets.find((a) => a.well_id === wellId);
    if (!asset || asset.latitude == null || asset.longitude == null) {
      console.log(`[MissionControl] flyTo: well ${wellId} has no coordinates`);
      return;
    }

    const Cesium = (window as any).Cesium;
    const viewer = cesiumViewerRef.current as any;

    console.log(`[MissionControl] flyTo: ${wellId} at lat=${asset.latitude} lon=${asset.longitude}`);
    if (viewer && viewer.camera && typeof viewer.camera.flyTo === 'function') {
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(asset.longitude, asset.latitude, 5000),
        duration: 3,
      });
    }
    setSelectedWell(wellId);
  };

  // Auto fly-to when investigation's wellId changes
  useEffect(() => {
    if (state.wellId && state.wellId !== selectedWell) {
      flyToWell(state.wellId);
    }
  }, [state.wellId]);

  const wellsWithCoords = assets.filter((a) => a.latitude != null && a.longitude != null);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>Mission Control</span>
        {selectedWell && (
          <span style={styles.flyBadge}>📍 {selectedWell}</span>
        )}
      </div>

      {/* CesiumJS mount point */}
      <div ref={viewerRef} style={styles.cesiumContainer} id="cesium-container" />

      {/* Fallback / legend if Cesium not loaded */}
      {!mapReady && (
        <div style={styles.fallback}>
          <div style={styles.fallbackTitle}>Asset Map — {wellsWithCoords.length} wells with coordinates</div>
          <div style={styles.legend}>
            {Object.entries(FINDING_COLORS).filter(([k]) => k !== 'default').map(([type, color]) => (
              <div key={type} style={styles.legendItem}>
                <div style={{ ...styles.legendDot, background: color }} />
                <span style={styles.legendLabel}>{type.replace(/_/g, ' ')}</span>
              </div>
            ))}
          </div>
          <div style={styles.assetGrid}>
            {assets.map((a) => (
              <button
                key={a.well_id}
                id={`well-btn-${a.well_id.replace(/\//g, '-')}`}
                style={{
                  ...styles.assetCard,
                  borderColor: selectedWell === a.well_id ? '#6366f1' : 'rgba(51,65,85,0.6)',
                  background: selectedWell === a.well_id ? 'rgba(99,102,241,0.15)' : 'rgba(15,23,42,0.6)',
                }}
                onClick={() => flyToWell(a.well_id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                    background: FINDING_COLORS[a.drone_finding?.finding_type || ''] || FINDING_COLORS.default,
                  }} />
                  <span style={styles.wellId}>{a.well_id}</span>
                </div>
                {a.drone_finding && (
                  <span style={styles.findingTag}>{a.drone_finding.finding_type.replace(/_/g, ' ')}</span>
                )}
                {a.latitude != null && (
                  <span style={styles.coords}>{a.latitude.toFixed(3)}°N, {a.longitude?.toFixed(3)}°E</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', height: '100%', gap: 10 },
  header: { display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: 1 },
  flyBadge: { fontSize: 12, background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', borderRadius: 4, padding: '2px 8px' },
  cesiumContainer: { flex: 1, borderRadius: 10, overflow: 'hidden', minHeight: 200 },
  fallback: { flex: 1, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' },
  fallbackTitle: { fontSize: 12, color: '#64748b' },
  legend: { display: 'flex', gap: 12, flexWrap: 'wrap' },
  legendItem: { display: 'flex', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: '50%', flexShrink: 0 },
  legendLabel: { fontSize: 11, color: '#94a3b8', textTransform: 'capitalize' },
  assetGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 },
  assetCard: {
    background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(51,65,85,0.6)', borderRadius: 8,
    padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 4,
    cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s ease',
  },
  wellId: { fontSize: 12, fontWeight: 600, color: '#e2e8f0' },
  findingTag: { fontSize: 10, color: '#94a3b8', textTransform: 'capitalize' },
  coords: { fontSize: 10, color: '#475569', fontFamily: 'monospace' },
};

'use client';
import React, { useEffect, useState, useMemo } from 'react';
import { useInvestigation } from './InvestigationContext';
import { MapPin, Layers } from 'lucide-react';
import Map, { Marker, Source, Layer, MapRef, NavigationControl } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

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

const VERDICT_HEX = {
  flagged: '#E4572E',
  corrected: '#D4A64A',
  validated: '#8EB69B',
  default: '#6B7A78', // slate
};

const getAssetColor = (asset: Asset) => {
  if (!asset.drone_finding) return VERDICT_HEX.default;
  const { confidence, finding_type } = asset.drone_finding;
  if (finding_type === 'normal_equipment_condition' || confidence < 0.4) return VERDICT_HEX.validated;
  if (confidence > 0.7) return VERDICT_HEX.flagged;
  return VERDICT_HEX.corrected;
};

interface AssetMapProps {
  token: string;
  wellId?: string;
}

// Wellhead SVG Icon
const WellheadIcon = ({ color, isSelected }: { color: string; isSelected: boolean }) => (
  <svg
    width={isSelected ? 44 : 24}
    height={isSelected ? 44 : 24}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{
      filter: isSelected ? `drop-shadow(0 0 10px ${color})` : 'none',
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
      transform: isSelected ? 'scale(1.1)' : 'scale(1)'
    }}
  >
    <path d="M12 2L12 22M8 5h8M7 9h10M9 13h6M10 17h4" stroke={color} strokeWidth={isSelected ? "2.5" : "2"} strokeLinecap="round" strokeLinejoin="round"/>
    <circle cx="12" cy="22" r="2" fill={color} />
  </svg>
);

export default function AssetMap({ token, wellId: propWellId }: AssetMapProps) {
  const mapRef = React.useRef<MapRef>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const { state } = useInvestigation();
  const activeWellId = propWellId || state.wellId;
  const [selectedWell, setSelectedWell] = useState<string | null>(activeWellId);
  const [showPipelines, setShowPipelines] = useState(true);
  const [hybridMode, setHybridMode] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE}/api/v1/assets`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setAssets(d.assets || []))
      .catch(() => {});
  }, [token]);

  const flyToWell = (wellId: string) => {
    const asset = assets.find((a) => a.well_id === wellId);
    if (!asset?.latitude || !asset?.longitude) return;
    mapRef.current?.flyTo({
      center: [asset.longitude, asset.latitude],
      zoom: 14,
      pitch: 45,
      duration: 1500,
    });
    setSelectedWell(wellId);
  };

  useEffect(() => {
    if (activeWellId && activeWellId !== selectedWell) flyToWell(activeWellId);
  }, [activeWellId, assets]);

  const wellsWithCoords = assets.filter((a) => a.latitude != null && a.longitude != null);
  const selectedAsset = assets.find((a) => a.well_id === selectedWell);

  // Generate GeoJSON for pipelines
  const pipelineGeoJSON = useMemo(() => {
    if (wellsWithCoords.length < 2) return null;
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: wellsWithCoords.map(a => [a.longitude, a.latitude])
          },
          properties: {}
        }
      ]
    };
  }, [wellsWithCoords]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, paddingBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <MapPin size={14} strokeWidth={1.5} style={{ color: 'var(--orion-indigo)' }} />
          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 }}>Mission Control</span>
          <span style={{ fontSize: 11, color: 'var(--orion-text-muted)' }}>
            {wellsWithCoords.length} wells · MapLibre + Esri
          </span>
          {selectedWell && (
            <span style={{ fontSize: 11, background: 'var(--orion-indigo-dim)', color: 'var(--orion-indigo)', borderRadius: 4, padding: '2px 8px', border: '1px solid var(--orion-indigo-border)' }}>
              📍 {selectedWell}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--orion-text-muted)', cursor: 'pointer' }}>
            <Layers size={13} strokeWidth={1.5} />
            <input type="checkbox" checked={showPipelines}
              onChange={(e) => setShowPipelines(e.target.checked)}
              style={{ accentColor: 'var(--orion-indigo)' }} />
            Pipelines
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--orion-text-muted)', cursor: 'pointer' }}>
            <input type="checkbox" checked={hybridMode}
              onChange={(e) => setHybridMode(e.target.checked)}
              style={{ accentColor: 'var(--orion-indigo)' }} />
            Hybrid Labels
          </label>
          <a href="/viewer/15-9-F-5" style={{ fontSize: 11, color: 'var(--orion-indigo)', textDecoration: 'none', padding: '4px 8px', border: '1px solid var(--orion-indigo-border)', borderRadius: 5 }}>
            3D View
          </a>
        </div>
      </div>

      <div style={{ position: 'relative', flex: 1, borderRadius: 10, overflow: 'hidden', minHeight: 200, background: '#0a0c0e' }}>
        <Map
          ref={mapRef}
          initialViewState={{
            longitude: 49.6,
            latitude: 25.4,
            zoom: 11,
            pitch: 30
          }}
          mapStyle={{
            version: 8,
            sources: {
              'esri-imagery': {
                type: 'raster',
                tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
                tileSize: 256,
                attribution: 'Esri, Maxar, Earthstar Geographics'
              },
              ...(hybridMode ? {
                'esri-labels': {
                  type: 'raster',
                  tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'],
                  tileSize: 256
                }
              } : {})
            },
            layers: [
              {
                id: 'satellite',
                type: 'raster',
                source: 'esri-imagery',
                minzoom: 0,
                maxzoom: 22
              },
              ...(hybridMode ? [{
                id: 'labels',
                type: 'raster',
                source: 'esri-labels',
                minzoom: 0,
                maxzoom: 22
              } as any] : [])
            ]
          }}
        >
          <NavigationControl position="bottom-right" showCompass={true} />

          {showPipelines && pipelineGeoJSON && (
            <Source id="pipelines" type="geojson" data={pipelineGeoJSON as any}>
              <Layer
                id="pipeline-line"
                type="line"
                paint={{
                  'line-color': '#2E9E8F',
                  'line-width': 2.5,
                  'line-dasharray': [2, 2],
                  'line-opacity': 0.7
                }}
              />
            </Source>
          )}

          {wellsWithCoords.map((asset) => {
            const color = getAssetColor(asset);
            const isSelected = selectedWell === asset.well_id;
            return (
              <Marker
                key={asset.well_id}
                longitude={asset.longitude!}
                latitude={asset.latitude!}
                anchor="bottom"
                onClick={e => {
                  e.originalEvent.stopPropagation();
                  setSelectedWell(asset.well_id);
                  flyToWell(asset.well_id);
                }}
                style={{ zIndex: isSelected ? 10 : 1 }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', transition: 'all 0.3s' }}>
                  {isSelected && (
                    <div style={{
                      background: '#2E9E8F', color: '#051F20', fontSize: 13, fontWeight: 900, padding: '4px 10px',
                      borderRadius: 6, marginBottom: 6, border: '2px solid #fff', whiteSpace: 'nowrap',
                      boxShadow: '0 0 15px rgba(46,158,143,0.8), 0 4px 6px rgba(0,0,0,0.5)', letterSpacing: 0.5
                    }}>
                      {asset.well_id}
                    </div>
                  )}
                  <WellheadIcon color={isSelected ? '#2E9E8F' : color} isSelected={isSelected} />
                </div>
              </Marker>
            );
          })}
        </Map>
      </div>

      {selectedAsset && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
          padding: '8px 12px', borderRadius: 8, flexWrap: 'wrap',
          background: 'var(--orion-bg-input)', border: '1px solid var(--orion-indigo-border)',
          backdropFilter: 'blur(12px)',
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--orion-indigo)' }}>{selectedAsset.well_id}</div>
          <div style={{ fontSize: 11, color: 'var(--orion-text-muted)' }}>
            {selectedAsset.field_name || 'Volve Field'} · {selectedAsset.well_type || '—'}
          </div>
          {selectedAsset.latitude && (
            <div style={{ fontSize: 10, color: 'var(--orion-text-muted)', fontFamily: 'var(--orion-font-mono)' }}>
              {selectedAsset.latitude.toFixed(4)}°N, {selectedAsset.longitude?.toFixed(4)}°E
            </div>
          )}
          {selectedAsset.drone_finding && (
            <span style={{
              fontSize: 10, padding: '2px 7px', borderRadius: 4,
              background: `${getAssetColor(selectedAsset)}22`,
              color: getAssetColor(selectedAsset),
              border: `1px solid ${getAssetColor(selectedAsset)}44`,
            }}>
              {selectedAsset.drone_finding.finding_type.replace(/_/g, ' ')}
            </span>
          )}
          <button onClick={() => setSelectedWell(null)}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--orion-text-muted)', cursor: 'pointer', fontSize: 16, padding: 0 }}>×</button>
        </div>
      )}
    </div>
  );
}

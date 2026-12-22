// IndiaCycloneMap — Leaflet map canvas shared across workspaces.
// Props control which overlays render: storm track, cone, ensemble, danger
// zones, alert pins, custom GeoJSON layers, uploaded GeoJSON.
import { useEffect, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  GeoJSON as LeafletGeoJSON,
  Marker,
  Polyline,
  Circle,
  CircleMarker,
  Popup,
  LayerGroup,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import type { Forecast, TrackPoint } from '../modules/types';
import { INDIA_MAINLAND_GEOJSON, INDIAN_SEAS_GEOJSON } from '../modules/geoBoundaries';

export interface DangerZone {
  id: string;
  kind: 'surge' | 'windswath' | 'corridor';
  positions: [number, number][];
  label: string;
  severity: 'extreme' | 'high' | 'moderate';
}

export interface AlertPin {
  id: string;
  name: string;
  lat: number;
  lon: number;
  level: 'none' | 'advisory' | 'watch' | 'warning';
  detail: string;
  geofenceKm?: number;
}

export interface GeoLayerState {
  coastline: boolean;
  seas: boolean;
  eez: boolean;
  custom: GeoJSON.FeatureCollection | null;
}

const iconCache = new Map<string, L.DivIcon>();
function stormIcon(windKt: number): L.DivIcon {
  const key = String(Math.round(windKt / 10));
  const color = windKt >= 96 ? '#FF4757' : windKt >= 64 ? '#FF6B35' : windKt >= 34 ? '#FFB020' : '#22D3EE';
  if (!iconCache.has(key)) {
    iconCache.set(
      key,
      L.divIcon({
        className: '',
        html: `<div style="width:22px;height:22px;border-radius:50%;background:radial-gradient(circle,${color} 0%,${color}cc 55%,transparent 75%);box-shadow:0 0 14px ${color};border:2px solid ${color}"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      })
    );
  }
  return iconCache.get(key)!;
}

const levelColors: Record<string, string> = {
  warning: '#FF4757',
  watch: '#FFB020',
  advisory: '#22D3EE',
  none: '#64748B',
};

function ClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function IndiaCycloneMap({
  forecast,
  showCone = true,
  showEnsemble = false,
  hourIndex,
  dangerZones = [],
  alertPins = [],
  geoLayers = { coastline: true, seas: true, eez: false, custom: null },
  center = [15.5, 83.5],
  zoom = 5,
  impactWards = [],
  onMapClick,
  height = '100%',
}: {
  forecast?: Forecast;
  showCone?: boolean;
  showEnsemble?: boolean;
  hourIndex?: number; // current scrubber time in hours
  dangerZones?: DangerZone[];
  alertPins?: AlertPin[];
  geoLayers?: GeoLayerState;
  center?: [number, number];
  zoom?: number;
  impactWards?: { id: string; lat: number; lon: number; name: string; buildingsPercent: number }[];
  onMapClick?: (lat: number, lon: number) => void;
  height?: string;
}) {
  const track = forecast?.track ?? [];
  const ahead = useMemo(() => track.filter((p) => p.timeHours >= (hourIndex ?? -72)), [track, hourIndex]);
  const behind = useMemo(() => track.filter((p) => p.timeHours < (hourIndex ?? -72)), [track, hourIndex]);
  const current = useMemo(
    () => track.reduce<TrackPoint | null>((best, p) => (!best || Math.abs(p.timeHours - (hourIndex ?? 0)) < Math.abs(best.timeHours - (hourIndex ?? 0)) ? p : best), null),
    [track, hourIndex]
  );

  // Cone polygon: lat/lon ring scaled from cone radii
  const coneRings = useMemo(() => {
    if (!forecast || !showCone) return [];
    return forecast.track
      .filter((p) => p.timeHours >= 0)
      .map((p, i) => {
        const km = forecast.coneKm[Math.min(i * 2, forecast.coneKm.length - 1)] ?? 80;
        return { center: [p.lat, p.lon] as [number, number], radiusKm: km };
      });
  }, [forecast, showCone]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-violet-500/20" style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom
        style={{ height: '100%', background: '#0B0714' }}
      >
        {onMapClick && <ClickHandler onMapClick={onMapClick} />}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; OpenStreetMap &copy; CARTO — Korak Space simulated overlay'
        />

        {/* India Geo layers */}
        {geoLayers.coastline && (
          <LeafletGeoJSON
            data={INDIA_MAINLAND_GEOJSON as unknown as GeoJSON.FeatureCollection}
            style={{ color: '#8B5CF6', weight: 1.4, fill: true, fillColor: '#322455', fillOpacity: 0.22 }}
          />
        )}
        {geoLayers.seas && (
          <LeafletGeoJSON
            data={INDIAN_SEAS_GEOJSON.features[0] && ({
              type: 'FeatureCollection',
              features: INDIAN_SEAS_GEOJSON.features.filter((f) => f.properties.name !== 'India EEZ (approx)'),
            } as unknown as GeoJSON.FeatureCollection)}
            style={{ color: '#22D3EE', weight: 0.8, fill: true, fillColor: '#0e7490', fillOpacity: 0.08, dashArray: '4 6' }}
          />
        )}
        {geoLayers.eez && (
          <LeafletGeoJSON
            data={({
              type: 'FeatureCollection',
              features: [INDIAN_SEAS_GEOJSON.features[2]],
            } as unknown as GeoJSON.FeatureCollection)}
            style={{ color: '#34D399', weight: 1, fill: true, fillColor: '#34D399', fillOpacity: 0.05, dashArray: '2 8' }}
          />
        )}
        {geoLayers.custom && (
          <LeafletGeoJSON
            data={geoLayers.custom as unknown as GeoJSON.FeatureCollection}
            style={{ color: '#FFB020', weight: 2, fill: true, fillColor: '#FFB020', fillOpacity: 0.1 }}
          />
        )}

        {/* Forecast cone */}
        <LayerGroup>
          {coneRings.map((ring, i) => (
            <Circle
              key={`cone-${i}`}
              center={ring.center}
              radius={ring.radiusKm * 1000}
              pathOptions={{ color: '#8B5CF6', weight: 0.7, fillOpacity: 0.05, fillColor: '#8B5CF6', dashArray: '3 6' }}
            />
          ))}
        </LayerGroup>

        {/* Ensemble spread */}
        {showEnsemble &&
          forecast?.ensemble.map((m) => (
            <Polyline
              key={`ens-${m.id}`}
              positions={m.points.map((p) => [p.lat, p.lon])}
              pathOptions={{ color: '#A78BFA', weight: 0.7, opacity: 0.4 }}
            />
          ))}

        {/* Track: history + forecast */}
        {behind.length > 1 && <Polyline positions={behind.map((p) => [p.lat, p.lon])} pathOptions={{ color: '#64748B', weight: 2, dashArray: '4 4' }} />}
        {ahead.length > 1 && <Polyline positions={ahead.map((p) => [p.lat, p.lon])} pathOptions={{ color: '#FF6B35', weight: 2.5 }} />}

        {/* Track points */}
        {track
          .filter((p) => p.timeHours % 12 === 0)
          .map((p) => (
            <CircleMarker
              key={`tp-${p.timeHours}`}
              center={[p.lat, p.lon]}
              radius={p.timeHours === 0 ? 6 : 3.5}
              pathOptions={{ color: p.windKt >= 96 ? '#FF4757' : p.windKt >= 64 ? '#FF6B35' : '#FFB020', fillOpacity: 0.9, weight: 1 }}
            >
              <Popup>
                <div className="font-mono">
                  <strong>{p.category}</strong>
                  <br />
                  T+{p.timeHours}h · {p.windKt} kt · {p.pressureHpa} hPa
                  <br />
                  {p.lat.toFixed(1)}°N {p.lon.toFixed(1)}°E
                </div>
              </Popup>
            </CircleMarker>
          ))}

        {/* Current storm position */}
        {current && <Marker position={[current.lat, current.lon]} icon={stormIcon(current.windKt)} />}

        {/* Danger zones */}
        {dangerZones.map((z) => (
          <LayerGroup key={z.id}>
            <Polyline
              positions={[...z.positions, z.positions[0]]}
              pathOptions={{
                color: z.severity === 'extreme' ? '#FF4757' : z.severity === 'high' ? '#FF6B35' : '#FFB020',
                weight: 1.4,
                fill: true,
                fillOpacity: z.kind === 'corridor' ? 0.08 : 0.16,
                fillColor: z.severity === 'extreme' ? '#FF4757' : z.severity === 'high' ? '#FF6B35' : '#FFB020',
                dashArray: z.kind === 'corridor' ? '6 6' : undefined,
              }}
            />
          </LayerGroup>
        ))}

        {/* Alert pins + geofences */}
        {alertPins.map((pin) => (
          <LayerGroup key={pin.id}>
            {pin.geofenceKm && (
              <Circle center={[pin.lat, pin.lon]} radius={pin.geofenceKm * 1000} pathOptions={{ color: levelColors[pin.level], weight: 0.8, fillOpacity: 0.04, dashArray: '2 6' }} />
            )}
            <CircleMarker
              center={[pin.lat, pin.lon]}
              radius={6}
              pathOptions={{ color: levelColors[pin.level], fillColor: levelColors[pin.level], fillOpacity: 0.85, weight: 2 }}
            >
              <Popup>
                <strong>{pin.name}</strong>
                <br />
                Alert level: <span style={{ color: levelColors[pin.level], textTransform: 'uppercase' }}>{pin.level}</span>
                <br />
                {pin.detail}
              </Popup>
            </CircleMarker>
          </LayerGroup>
        ))}

        {/* Damage assessment wards */}
        {impactWards.map((w) => (
          <CircleMarker
            key={w.id}
            center={[w.lat, w.lon]}
            radius={4 + Math.min(10, w.buildingsPercent / 4)}
            pathOptions={{ color: w.buildingsPercent > 30 ? '#FF4757' : w.buildingsPercent > 15 ? '#FF6B35' : '#FFB020', fillOpacity: 0.55, weight: 1 }}
          >
            <Popup>
              <strong>{w.name}</strong>
              <br />
              Buildings damaged: {w.buildingsPercent}%
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <div className="pointer-events-none absolute bottom-2 left-2 z-[500] rounded-md border border-violet-500/25 bg-obsidian-950/85 px-2.5 py-1.5 font-mono text-[10px] leading-relaxed text-slate-400">
        {forecast ? (
          <>
            <span className="text-violet-300">{forecast.stormName}</span> · {forecast.currentWindKt} kt · {forecast.currentPressureHpa} hPa
            <br />
            {forecast.currentLat.toFixed(1)}°N {forecast.currentLon.toFixed(1)}°E · {forecast.basin}
          </>
        ) : (
          'KORAK SPACE · GEO LAYER ACTIVE'
        )}
      </div>
    </div>
  );
}

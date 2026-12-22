import { useMemo, useState } from 'react';
import IndiaCycloneMap, { type AlertPin } from '../../components/IndiaCycloneMap';
import { Badge, Metric, Panel, SimBadge } from '../../components/ui';
import { SEED_FORECAST, SEED_LOCATIONS } from '../seedData';
import { MapPin, Search, Timer } from 'lucide-react';

// haversine distance km
function distKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const la1 = (aLat * Math.PI) / 180;
  const la2 = (bLat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function alertLevel(km: number, geofenceKm: number, etaHours: number | null): 'none' | 'advisory' | 'watch' | 'warning' {
  if (etaHours !== null && etaHours < 36 && km < geofenceKm * 1.2) return 'warning';
  if (etaHours !== null && etaHours < 60 && km < geofenceKm * 2) return 'watch';
  if (km < geofenceKm * 3) return 'advisory';
  return 'none';
}

const LEAD_MAP: Record<string, string> = { warning: 'WARNING · act now', watch: 'WATCH · 36–60h', advisory: 'ADVISORY · monitor', none: 'No active alert' };

export default function LocationAlerts() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('ongole');
  const [pin, setPin] = useState<{ lat: number; lon: number } | null>(null);

  const results = useMemo(() => {
    const storm = SEED_FORECAST;
    const items = SEED_LOCATIONS.map((loc) => {
      const km = distKm(loc.lat, loc.lon, storm.currentLat, storm.currentLon);
      const eta = storm.landfallEtaHours !== null ? storm.landfallEtaHours - km / Math.max(1, storm.speedKt) * 0.6 : null;
      const level = alertLevel(km, loc.geofenceKm, eta);
      return { ...loc, km, eta, level };
    });
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q) || i.state.toLowerCase().includes(q)) : items;
  }, [query]);

  const selected = results.find((r) => r.id === selectedId) ?? results[0];

  const pins: AlertPin[] = results.map((r) => ({
    id: r.id,
    name: r.name,
    lat: r.lat,
    lon: r.lon,
    level: r.level,
    detail: `${Math.round(r.km)} km from storm center · ETA T+${Math.round(r.eta ?? 0)}h`,
    geofenceKm: r.geofenceKm,
  }));

  const pinPins: AlertPin[] = pin
    ? [{ id: 'custom-pin', name: `Dropped pin ${pin.lat.toFixed(2)}°N ${pin.lon.toFixed(2)}°E`, lat: pin.lat, lon: pin.lon, level: alertLevel(distKm(pin.lat, pin.lon, SEED_FORECAST.currentLat, SEED_FORECAST.currentLon), 50, SEED_FORECAST.landfallEtaHours), detail: 'Manual geofence check (50 km default)' }]
    : [];

  const leadHours = selected ? Math.max(0, Math.round((selected.eta ?? 0) - 12)) : 0;

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Alert Lookup" subtitle="Search district / coastal station, or drop a pin on the map" right={<SimBadge />}>
          <div className="flex items-center gap-2 rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2">
            <Search size={14} className="text-slate-500" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chennai, Visakhapatnam, Paradip, Kochi, Bhuj…"
              className="w-full bg-transparent text-xs text-slate-200 placeholder:text-slate-600 outline-none"
            />
          </div>
          <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedId(r.id)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                  selected?.id === r.id ? 'border-violet-500/40 bg-violet-500/15' : 'border-violet-500/10 bg-obsidian-900/50 hover:border-violet-500/30'
                }`}
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">{r.name}</div>
                  <div className="text-[10px] text-slate-500">{r.state} · pop {(r.population / 1000).toFixed(0)}k</div>
                </div>
                <Badge tone={r.level === 'warning' ? 'red' : r.level === 'watch' ? 'amber' : r.level === 'advisory' ? 'cyan' : 'slate'}>
                  {r.level}
                </Badge>
              </button>
            ))}
            {results.length === 0 && <p className="py-4 text-center text-xs text-slate-500">No stations match “{query}”.</p>}
          </div>
        </Panel>

        {selected && (
          <Panel title={`${selected.name} Alert Card`} subtitle={`${selected.lat}°N ${selected.lon}°E`}>
            <div className="grid grid-cols-2 gap-2">
              <Metric label="Distance to center" value={Math.round(selected.km)} unit="km" />
              <Metric label="Geofence radius" value={selected.geofenceKm} unit="km" tone="violet" />
              <Metric label="ETA to impact" value={`T+${Math.round(selected.eta ?? 0)}`} unit="h" tone="amber" />
              <Metric label="Lead time" value={`${leadHours}h`} unit="min 12h req" tone={leadHours >= 12 ? 'green' : 'red'} />
            </div>
            <div className={`mt-3 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${selected.level === 'warning' ? 'border-rose-500/40 bg-rose-500/10 text-rose-200' : selected.level === 'watch' ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-violet-500/30 bg-violet-500/10 text-violet-200'}`}>
              {selected.level !== 'none' && <Timer size={13} />}
              {LEAD_MAP[selected.level]}
              {selected.level === 'warning' && <span className="ml-auto font-mono text-[10px] text-rose-300">T-{leadHours}h countdown</span>}
            </div>
          </Panel>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <IndiaCycloneMap
          forecast={SEED_FORECAST}
          hourIndex={0}
          alertPins={[...pins, ...pinPins]}
          onMapClick={(lat, lon) => setPin({ lat, lon })}
          height="560px"
        />
        <Panel title="Geofence Check" subtitle="Click the map to drop a coordinate pin — geofence evaluated instantly">
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
            <MapPin size={13} className="text-violet-300" />
            {pin
              ? `Pin at ${pin.lat.toFixed(3)}°N ${pin.lon.toFixed(3)}°E — ${Math.round(distKm(pin.lat, pin.lon, SEED_FORECAST.currentLat, SEED_FORECAST.currentLon))} km from center`
              : 'No custom pin dropped yet. Click anywhere on the map (coast, sea or inland).'}
            {pin && (
              <button onClick={() => setPin(null)} className="ml-auto rounded-md border border-slate-600/40 px-2 py-0.5 text-[10px] text-slate-400 hover:text-slate-200">
                Clear pin
              </button>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

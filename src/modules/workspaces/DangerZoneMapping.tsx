import { useMemo, useState } from 'react';
import IndiaCycloneMap, { type DangerZone } from '../../components/IndiaCycloneMap';
import { Badge, Panel, SimBadge } from '../../components/ui';
import { SEED_FORECAST } from '../seedData';

// Generate smooth polygons anchored on the landfall sector
function blob(center: [number, number], rx: number, ry: number, n = 14, seed = 1): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const w = Math.sin(i * 3.7 * seed) * 0.15 + 1;
    return [center[0] + Math.sin(a) * ry * w, center[1] + Math.cos(a) * rx * w] as [number, number];
  });
}

const ALL_ZONES: DangerZone[] = [
  { id: 'surge-1', kind: 'surge', label: 'Storm surge 4–6 m · Ongole–Bapatla', severity: 'extreme', positions: blob([15.7, 80.35], 0.55, 0.35) },
  { id: 'surge-2', kind: 'surge', label: 'Storm surge 2–4 m · Nellore coast', severity: 'high', positions: blob([14.6, 80.1, ], 0.45, 0.3, 14, 1.4) },
  { id: 'wind-1', kind: 'windswath', label: 'Wind swath ≥ 120 kt (72h)', severity: 'extreme', positions: blob([15.9, 80.5], 0.9, 0.7, 16, 0.7) },
  { id: 'wind-2', kind: 'windswath', label: 'Wind swath ≥ 90 kt', severity: 'high', positions: blob([15.9, 80.5], 1.5, 1.1, 16, 1.1) },
  { id: 'wind-3', kind: 'windswath', label: 'Wind swath ≥ 60 kt', severity: 'moderate', positions: blob([15.9, 80.5], 2.3, 1.7, 16, 1.5) },
  { id: 'corr-1', kind: 'corridor', label: 'Evacuation corridor 4A (NH-16 inland)', severity: 'moderate', positions: [[15.6, 80.3], [15.7, 80.6], [15.9, 80.95], [16.05, 81.2]] },
  { id: 'corr-2', kind: 'corridor', label: 'Evacuation corridor 4B (NH-167)', severity: 'moderate', positions: [[15.2, 80.2], [15.1, 80.55], [15.0, 80.95], [14.95, 81.3]] },
];

const KIND_LABEL: Record<DangerZone['kind'], string> = {
  surge: 'Storm-surge inundation',
  windswath: 'Wind-swath buffer',
  corridor: 'Evacuation corridor',
};

export default function DangerZoneMapping() {
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(ALL_ZONES.map((z) => [z.id, z.kind !== 'corridor']))
  );
  const [hourIndex, setHourIndex] = useState(24);

  const zones = useMemo(() => ALL_ZONES.filter((z) => enabled[z.id]), [enabled]);

  // Timeline scaling: closer to landfall → zones swell
  const scaled = useMemo(() => {
    const f = 0.6 + Math.min(1, Math.max(0, (hourIndex - 6) / 42)) * 0.6;
    return zones.map((z) =>
      z.kind === 'corridor'
        ? z
        : { ...z, positions: z.positions.map(([la, lo]) => [14.5 + (la - 14.5) * f + 0.2, 78.8 + (lo - 78.8) * f] as [number, number]) }
    );
  }, [zones, hourIndex]);

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Danger Layers" subtitle="Toggle overlays — legend colors map to severity" right={<SimBadge />}>
          {(['surge', 'windswath', 'corridor'] as const).map((kind) => (
            <div key={kind} className="mb-3">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{KIND_LABEL[kind]}</div>
              {ALL_ZONES.filter((z) => z.kind === kind).map((z) => (
                <label key={z.id} className="mb-1 flex cursor-pointer items-center gap-2 rounded-lg border border-violet-500/10 bg-obsidian-900/50 px-3 py-2 text-[11px] text-slate-300 hover:border-violet-500/30">
                  <input type="checkbox" checked={enabled[z.id]} onChange={() => setEnabled((e) => ({ ...e, [z.id]: !e[z.id] }))} className="accent-violet-500" />
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${z.severity === 'extreme' ? 'bg-rose-500' : z.severity === 'high' ? 'bg-orange-500' : 'bg-amber-400'}`}
                  />
                  <span className="flex-1">{z.label}</span>
                </label>
              ))}
            </div>
          ))}
        </Panel>

        <Panel title="Severity Legend">
          <div className="space-y-1.5 text-[11px] text-slate-300">
            <div className="flex items-center gap-2"><span className="h-3 w-6 rounded bg-rose-500/60" /> Extreme — mandatory evacuation</div>
            <div className="flex items-center gap-2"><span className="h-3 w-6 rounded bg-orange-500/60" /> High — evacuation advised</div>
            <div className="flex items-center gap-2"><span className="h-3 w-6 rounded bg-amber-400/60" /> Moderate — be ready to move</div>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <IndiaCycloneMap forecast={SEED_FORECAST} hourIndex={hourIndex} dangerZones={scaled} showCone={false} height="500px" />
        <Panel title="Timeline Sync" subtitle="Zones swell as the storm approaches landfall">
          <input type="range" min={0} max={72} step={6} value={hourIndex} onChange={(e) => setHourIndex(Number(e.target.value))} className="w-full" />
          <div className="mt-2 flex justify-between font-mono text-[9px] text-slate-500">
            {[0, 12, 24, 36, 48, 60, 72].map((h) => (
              <button key={h} onClick={() => setHourIndex(h)} className={hourIndex === h ? 'font-bold text-violet-300' : 'hover:text-violet-300'}>
                T+{h}h
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="orange">{scaled.length} layers active</Badge>
            <Badge tone="violet">Population in extreme zone ≈ 412,000</Badge>
            <Badge tone="cyan">Shelter capacity linked: 186 shelters</Badge>
          </div>
        </Panel>
      </div>
    </div>
  );
}

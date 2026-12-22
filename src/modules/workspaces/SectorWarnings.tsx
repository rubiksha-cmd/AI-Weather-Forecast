import { useState } from 'react';
import { Badge, Panel, SeverityIcon, SimBadge } from '../../components/ui';
import { SEED_ADVISORIES } from '../seedData';
import { Anchor, Plane, Shield, Ship } from 'lucide-react';

const SECTORS = [
  { id: 'shipping', label: 'Shipping / Ports', icon: Ship },
  { id: 'aviation', label: 'Aviation / ATC', icon: Plane },
  { id: 'shelters', label: 'Shelters / Civil Defense', icon: Shield },
  { id: 'fishermen', label: 'Fishermen / Marine', icon: Anchor },
] as const;

const BEAUFORT_GUIDE = [
  'Beaufort 0–3 · Sea state calm–slight: all normal operations',
  'Beaufort 4–6 · Sea state moderate: small craft caution, deck cargo lashed',
  'Beaufort 7–8 · Sea state rough: port signals 3–5, fishing suspended, ground delays',
  'Beaufort 9–10 · Sea state very rough: signal 8–9, evacuation of low berths, diversions',
  'Beaufort 11+ · Sea state phenomenal: signal 10+, total suspension, shelter-in-place',
];

export default function SectorWarnings() {
  const [active, setActive] = useState<string>('all');
  const [severity, setSeverity] = useState<string>('all');

  const filtered = SEED_ADVISORIES.filter(
    (a) => (active === 'all' || a.sector === active) && (severity === 'all' || a.severity === severity)
  );

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Advisory Filter" subtitle="Sector and severity filters apply across the advisory board" right={<SimBadge />}>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActive('all')}
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium ${active === 'all' ? 'border-violet-500/40 bg-violet-500/15 text-violet-200' : 'border-slate-600/40 text-slate-400 hover:text-slate-200'}`}
          >
            All sectors
          </button>
          {SECTORS.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium ${active === s.id ? 'border-violet-500/40 bg-violet-500/15 text-violet-200' : 'border-slate-600/40 text-slate-400 hover:text-slate-200'}`}
            >
              <s.icon size={12} /> {s.label}
            </button>
          ))}
          <span className="mx-2 hidden w-px bg-slate-700 sm:block" />
          {['all', 'advisory', 'watch', 'warning'].map((s) => (
            <button
              key={s}
              onClick={() => setSeverity(s)}
              className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium capitalize ${severity === s ? 'border-amber-500/40 bg-amber-500/15 text-amber-200' : 'border-slate-600/40 text-slate-400 hover:text-slate-200'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {filtered.map((a) => (
            <Panel key={a.id} className="glass-hover">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <SeverityIcon severity={a.severity} />
                    <h4 className="text-sm font-semibold text-slate-100">{a.title}</h4>
                  </div>
                  <p className="mt-0.5 text-[10px] uppercase tracking-widest text-slate-500">
                    {SECTORS.find((s) => s.id === a.sector)?.label} · {a.zone} · issued {a.issuedAgoHours}h ago
                  </p>
                </div>
                <Badge tone={a.severity === 'warning' ? 'red' : a.severity === 'watch' ? 'amber' : 'cyan'}>{a.severity}</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{a.message}</p>
              {a.beaufort > 0 && (
                <div className="mt-2 flex items-center gap-2 font-mono text-[10px] text-slate-400">
                  <span className="rounded bg-obsidian-900 px-1.5 py-0.5 text-amber-300">Bft {a.beaufort}</span>
                  <span>{a.seaState}</span>
                </div>
              )}
            </Panel>
          ))}
          {filtered.length === 0 && <Panel><p className="py-6 text-center text-xs text-slate-500">No advisories match the current filter.</p></Panel>}
        </div>

        <div className="space-y-4">
          <Panel title="Beaufort / Sea-State Guidance" subtitle="Reference ladder used by the advisory engine">
            <ol className="space-y-2">
              {BEAUFORT_GUIDE.map((g, i) => (
                <li key={i} className="flex items-start gap-3 rounded-lg border border-violet-500/10 bg-obsidian-900/50 px-3 py-2 text-[11px] text-slate-300">
                  <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${i <= 1 ? 'bg-emerald-400' : i === 2 ? 'bg-amber-400' : 'bg-rose-400'}`} />
                  {g}
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Sector Alert Matrix" subtitle="Current peak severity by sector">
            <div className="grid grid-cols-2 gap-2">
              {SECTORS.map((s) => {
                const advs = SEED_ADVISORIES.filter((a) => a.sector === s.id);
                const worst = advs.some((a) => a.severity === 'warning') ? 'warning' : advs.some((a) => a.severity === 'watch') ? 'watch' : 'advisory';
                return (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-violet-500/10 bg-obsidian-900/50 px-3 py-2.5">
                    <span className="flex items-center gap-2 text-[11px] text-slate-300"><s.icon size={13} className="text-violet-300" />{s.label}</span>
                    <Badge tone={worst === 'warning' ? 'red' : worst === 'watch' ? 'amber' : 'cyan'}>{worst}</Badge>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

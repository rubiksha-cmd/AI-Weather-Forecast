import { useEffect, useState } from 'react';
import IndiaCycloneMap from '../../components/IndiaCycloneMap';
import { Badge, Metric, Panel, SimBadge } from '../../components/ui';
import { getActivePlugin } from '../../services/modelEngine';
import type { Forecast } from '../types';
import { Eye, Layers3 } from 'lucide-react';

const HOUR_MARKS = [-72, -48, -24, 0, 6, 12, 18, 24, 36, 48, 60, 72];

export default function PathPrediction() {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [hour, setHour] = useState(0);
  const [showEnsemble, setShowEnsemble] = useState(false);
  const [showCone, setShowCone] = useState(true);

  useEffect(() => {
    getActivePlugin()
      .predictForecast()
      .then(setForecast)
      .catch(() => setForecast(null));
  }, []);

  const current = forecast?.track.find((p) => p.timeHours === hour) ?? null;
  const aheadPoints = forecast?.track.filter((p) => p.timeHours >= 0) ?? [];
  const etaLabel = (h: number) => (h === 0 ? 'NOW' : h < 0 ? `T-${-h}h` : `T+${h}h`);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="flex flex-col gap-4">
        <IndiaCycloneMap
          forecast={forecast ?? undefined}
          showCone={showCone}
          showEnsemble={showEnsemble}
          hourIndex={hour}
          height="480px"
        />
        <Panel
          title="Landfall ETA Scrubber"
          subtitle="Drag through the forecast timeline — map, cone and telemetry follow"
          right={
            <div className="flex gap-2">
              <button
                onClick={() => setShowCone((s) => !s)}
                className={`rounded-md border px-2 py-1 text-[10px] font-medium ${showCone ? 'border-violet-500/40 bg-violet-500/15 text-violet-200' : 'border-slate-600/40 text-slate-400'}`}
              >
                <Layers3 size={11} className="mr-1 inline" /> CONE
              </button>
              <button
                onClick={() => setShowEnsemble((s) => !s)}
                className={`rounded-md border px-2 py-1 text-[10px] font-medium ${showEnsemble ? 'border-violet-500/40 bg-violet-500/15 text-violet-200' : 'border-slate-600/40 text-slate-400'}`}
              >
                <Eye size={11} className="mr-1 inline" /> ENSEMBLE SPREAD
              </button>
            </div>
          }
        >
          <input
            type="range"
            min={-72}
            max={72}
            step={6}
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
            className="w-full"
          />
          <div className="mt-2 flex justify-between font-mono text-[9px] text-slate-500">
            {HOUR_MARKS.map((h) => (
              <button key={h} onClick={() => setHour(h)} className={`hover:text-violet-300 ${hour === h ? 'text-violet-300 font-bold' : ''}`}>
                {etaLabel(h)}
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Active Telemetry" right={<SimBadge />}>
          <div className="grid grid-cols-2 gap-2">
            <Metric label="Wind" value={current?.windKt ?? '—'} unit="kt" tone="amber" />
            <Metric label="Pressure" value={current?.pressureHpa ?? '—'} unit="hPa" tone="violet" />
            <Metric label="Position" value={current ? `${current.lat.toFixed(1)}°N` : '—'} />
            <Metric label="Longitude" value={current ? `${current.lon.toFixed(1)}°E` : '—'} />
          </div>
          <div className="mt-3 flex items-center justify-between rounded-lg border border-violet-500/15 bg-obsidian-900/60 px-3 py-2">
            <span className="text-[11px] text-slate-400">Landfall ETA</span>
            <span className="font-mono text-sm font-bold text-amber-300">T+{forecast?.landfallEtaHours ?? '—'}h</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{forecast?.landfallLocation ?? '—'}</p>
        </Panel>

        <Panel title="Forecast Points" subtitle="6h / 12h / 24h / 72h official points">
          <div className="space-y-2">
            {[6, 12, 24, 72].map((h) => {
              const p = aheadPoints.find((t) => t.timeHours === h);
              if (!p) return null;
              return (
                <div key={h} className="flex items-center justify-between rounded-lg border border-violet-500/10 bg-obsidian-900/50 px-3 py-2">
                  <Badge tone={h <= 24 ? 'orange' : 'violet'}>T+{h}h</Badge>
                  <span className="font-mono text-[11px] text-slate-300">{p.lat.toFixed(1)}°N {p.lon.toFixed(1)}°E</span>
                  <span className="font-mono text-[11px] font-semibold text-amber-300">{p.windKt} kt</span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel title="Uncertainty Envelope" subtitle="70th-percentile cone radius by hour">
          <div className="space-y-1.5">
            {forecast?.coneKm.map((km, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-10 font-mono text-[10px] text-slate-500">+{i * 12}h</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-obsidian-700">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-violet-400" style={{ width: `${(km / 300) * 100}%` }} />
                </div>
                <span className="w-14 text-right font-mono text-[10px] text-slate-400">{km} km</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

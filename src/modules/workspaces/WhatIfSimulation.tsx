import { useEffect, useState } from 'react';
import IndiaCycloneMap from '../../components/IndiaCycloneMap';
import { Metric, Panel, SliderRow, SimBadge, Badge } from '../../components/ui';
import { getActivePlugin } from '../../services/modelEngine';
import type { Forecast, SimParams, TrackPoint } from '../types';
import { RotateCcw } from 'lucide-react';

const DEFAULTS: SimParams = {
  sstAnomaly: 1.1,
  windShear: 9,
  translationSpeed: 11,
  landfallAngle: 275,
  initialIntensityKt: 85,
};

export default function WhatIfSimulation() {
  const [params, setParams] = useState<SimParams>(DEFAULTS);
  const [simTrack, setSimTrack] = useState<TrackPoint[]>([]);
  const [peakKt, setPeakKt] = useState(0);
  const [shiftKm, setShiftKm] = useState(0);
  const [baseline, setBaseline] = useState<Forecast | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    getActivePlugin().predictForecast().then(setBaseline).catch(() => setBaseline(null));
  }, []);

  useEffect(() => {
    setRunning(true);
    const t = setTimeout(() => {
      getActivePlugin()
        .simulate(params)
        .then((r) => {
          setSimTrack(r.track);
          setPeakKt(r.peakKt);
          setShiftKm(r.landfallShiftKm);
        })
        .finally(() => setRunning(false));
    }, 180);
    return () => clearTimeout(t);
  }, [params]);

  const set = (k: keyof SimParams) => (v: number) => setParams((p) => ({ ...p, [k]: v }));
  const simForecast: Forecast | undefined = baseline && simTrack.length
    ? { ...baseline, track: simTrack }
    : baseline ?? undefined;

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Scenario Sliders" subtitle="Every change re-runs the intensity model live" right={<SimBadge />}>
          <SliderRow label="SST anomaly" hint="warmer water → fuel" value={params.sstAnomaly} min={-2} max={3} step={0.1} unit="°C" onChange={set('sstAnomaly')} />
          <SliderRow label="Vertical wind shear" hint="high shear tears apart" value={params.windShear} min={0} max={40} unit="kt" onChange={set('windShear')} />
          <SliderRow label="Translation speed" hint="storm forward motion" value={params.translationSpeed} min={5} max={25} unit="kt" onChange={set('translationSpeed')} />
          <SliderRow label="Landfall angle" hint="270° = direct onshore" value={params.landfallAngle} min={180} max={360} unit="°" onChange={set('landfallAngle')} />
          <SliderRow label="Initial intensity" value={params.initialIntensityKt} min={35} max={140} unit="kt" onChange={set('initialIntensityKt')} />
          <button
            onClick={() => setParams(DEFAULTS)}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/30 bg-violet-500/10 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/20"
          >
            <RotateCcw size={12} /> Reset to analysis values
          </button>
        </Panel>

        <Panel title="Scenario Telemetry">
          <div className="grid grid-cols-2 gap-2">
            <Metric label="Simulated peak" value={running ? '…' : peakKt} unit="kt" tone="amber" />
            <Metric label="Landfall shift" value={running ? '…' : shiftKm} unit="km" tone="violet" />
            <Metric label="Category at peak" value={peakKt >= 137 ? 'ESCS' : peakKt >= 104 ? 'VSCS' : peakKt >= 64 ? 'SCS' : 'CS'} />
            <Metric label="Surge potential" value={peakKt >= 110 ? '5–7 m' : peakKt >= 85 ? '3–5 m' : '1–3 m'} tone="red" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone={peakKt >= 104 ? 'red' : 'amber'}>
              {peakKt >= params.initialIntensityKt ? 'Intensifies beyond analysis' : 'Weaker than analysis'}
            </Badge>
            <Badge tone="violet">{Math.abs(shiftKm) < 20 ? 'Track near-nominal' : shiftKm > 0 ? 'Northward shift' : 'Southward shift'}</Badge>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <IndiaCycloneMap
          forecast={simForecast ?? undefined}
          showCone={false}
          hourIndex={24}
          height="470px"
        />
        <Panel title="Simulated Intensity Curve" subtitle="Solid = scenario · dashed grey = official analysis">
          <svg viewBox="0 0 640 160" className="w-full">
            <polyline
              fill="none"
              stroke="#475569"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              points={(baseline?.track ?? [])
                .filter((p) => p.timeHours >= 0)
                .map((p, i) => `${(i / 8) * 640},${150 - ((p.windKt - 30) / 100) * 140}`)
                .join(' ')}
            />
            <polyline
              fill="none"
              stroke="#FF6B35"
              strokeWidth="2.5"
              points={simTrack
                .filter((p) => p.timeHours >= 0)
                .map((p, i) => `${(i / 8) * 640},${150 - ((p.windKt - 30) / 100) * 140}`)
                .join(' ')}
            />
            {simTrack.filter((p) => p.timeHours >= 0).map((p, i) => (
              <circle key={i} cx={(i / 8) * 640} cy={150 - ((p.windKt - 30) / 100) * 140} r="2.5" fill="#FFB020" />
            ))}
            <text x="4" y="14" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">160 kt</text>
            <text x="4" y="150" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">30 kt</text>
            <text x="560" y="156" fill="#64748B" fontSize="9" fontFamily="JetBrains Mono">+72h</text>
          </svg>
        </Panel>
      </div>
    </div>
  );
}

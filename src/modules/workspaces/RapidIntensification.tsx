import { useEffect, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { Badge, Gauge, Metric, Panel, SimBadge } from '../../components/ui';
import { getActivePlugin } from '../../services/modelEngine';
import type { Forecast } from '../types';
import { Activity, ArrowDown, Wind } from 'lucide-react';

const RI_THRESHOLDS = [
  { label: 'ΔP ≥ 24 hPa/24h', met: true },
  { label: 'ΔV ≥ 30 kt/24h', met: true },
  { label: 'SST ≥ 30 °C under core', met: true },
  { label: 'Shear < 10 kt', met: false },
  { label: 'OHC ≥ 60 kJ/cm²', met: true },
];

export default function RapidIntensification() {
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [riProb, setRiProb] = useState(38);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    getActivePlugin()
      .predictForecast()
      .then((f) => {
        setForecast(f);
        setRiProb(f.riProbability);
      });
    timer.current = setInterval(() => {
      setRiProb((p) => Math.max(18, Math.min(72, p + (Math.random() * 8 - 4))));
    }, 4000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const series =
    forecast?.track
      .filter((p) => p.timeHours >= -24)
      .map((p) => ({
        t: `T${p.timeHours >= 0 ? '+' : ''}${p.timeHours}h`,
        wind: p.windKt,
        pressure: p.pressureHpa,
      })) ?? [];

  // pressure drop & wind acceleration over next 24h
  const nowPt = forecast?.track.find((p) => p.timeHours === 0);
  const plus24 = forecast?.track.find((p) => p.timeHours === 24);
  const dP = nowPt && plus24 ? nowPt.pressureHpa - plus24.pressureHpa : 0;
  const dV = nowPt && plus24 ? plus24.windKt - nowPt.windKt : 0;

  return (
    <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="RI Probability Gauge" subtitle="Probability of 30+ kt intensification in 24h" right={<SimBadge />}>
          <Gauge value={riProb} label="Rapid Intensification" sublabel="Ensemble mean · updated 4s" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Metric label="Pressure drop /24h" value={`${dP}`} unit="hPa" tone="violet" />
            <Metric label="Wind gain /24h" value={`+${dV}`} unit="kt" tone="amber" />
          </div>
        </Panel>

        <Panel title="SHIPS-Style Threshold Badges" subtitle="Operational RI indicator screens">
          <div className="flex flex-wrap gap-2">
            {RI_THRESHOLDS.map((t) => (
              <Badge key={t.label} tone={t.met ? 'green' : 'slate'}>
                <Activity size={11} /> {t.label} {t.met ? '✓' : '·'}
              </Badge>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
            <ArrowDown size={11} className="mr-1 inline" />
            4 of 5 SHIPS screens met — RI window open through T+24h, highest confidence T+12–18h.
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Wind Acceleration" subtitle="kt vs forecast hour">
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={series}>
              <defs>
                <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF6B35" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#FF6B35" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#241840" strokeDasharray="3 6" />
              <XAxis dataKey="t" tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
              <YAxis tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} domain={['dataMin - 10', 'dataMax + 10']} />
              <Tooltip contentStyle={{ background: '#140D24', border: '1px solid #8B5CF655', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 12 }} />
              <Area type="monotone" dataKey="wind" stroke="#FF6B35" strokeWidth={2} fill="url(#windGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Pressure Fall" subtitle="hPa vs forecast hour — steep fall signals RI onset">
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={series}>
              <CartesianGrid stroke="#241840" strokeDasharray="3 6" />
              <XAxis dataKey="t" tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
              <YAxis reversed domain={['dataMax + 4', 'dataMin - 4']} tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
              <Tooltip contentStyle={{ background: '#140D24', border: '1px solid #8B5CF655', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 12 }} />
              <Line type="monotone" dataKey="pressure" stroke="#A855F7" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>

        <Panel title="Environment Monitor" right={<SimBadge label="Demo weights" />}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="SST under core" value="29.8" unit="°C" tone="amber" />
            <Metric label="Shear 200-850" value="9" unit="kt" tone="green" />
            <Metric label="OHC" value="72" unit="kJ/cm²" tone="violet" />
            <Metric label="Mid-level RH" value="74" unit="%" tone="green" />
          </div>
          <p className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
            <Wind size={12} className="text-violet-300" />
            Background flow supports 10–15 kt translation WNW; no dry-air entrainment detected on water-vapor imagery.
          </p>
        </Panel>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Panel, SimBadge } from '../../components/ui';
import { getActivePlugin } from '../../services/modelEngine';
import type { FeatureImportance } from '../types';
import { Brain, CircleCheck, MessageSquare } from 'lucide-react';

export default function ExplainableAI() {
  const [data, setData] = useState<{ importance: FeatureImportance[]; narrative: string[] } | null>(null);

  useEffect(() => {
    getActivePlugin()
      .explain()
      .then(setData)
      .catch(() => setData(null));
  }, []);

  const importance = data?.importance ?? [];
  const chartData = [...importance].sort((a, b) => b.value - a.value);

  // SHAP-style waterfall: cumulative from base 62 kt to final 115 kt
  let cumulative = 62;
  const waterfall = importance.map((f) => {
    const start = cumulative;
    cumulative += f.value * 100;
    return { name: f.feature, start, end: cumulative, delta: f.value * 100, direction: f.direction };
  });

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Feature Importance" subtitle="Global attribution — what drives the current intensity forecast" right={<SimBadge />}>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 8, right: 30 }}>
            <CartesianGrid stroke="#241840" strokeDasharray="3 6" horizontal={false} />
            <XAxis type="number" domain={[-0.4, 0.4]} tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
            <YAxis type="category" dataKey="feature" width={170} tick={{ fill: '#94A3B8', fontSize: 10 }} />
            <Tooltip
              contentStyle={{ background: '#140D24', border: '1px solid #8B5CF655', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 12 }}
              formatter={(v) => [Number(v).toFixed(2), 'contribution']}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={14}>
              {chartData.map((f, i) => (
                <Cell key={i} fill={f.direction === 'intensify' ? '#A855F7' : f.direction === 'weaken' ? '#22D3EE' : '#475569'} />
              ))}
              <LabelList dataKey="value" position="right" formatter={(v) => Number(v).toFixed(2)} style={{ fill: '#64748B', fontSize: 9, fontFamily: 'JetBrains Mono' }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-2 flex gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-violet-500" /> pushes intensification</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-cyan-500" /> suppresses</span>
        </div>
      </Panel>

      <Panel title="SHAP-Style Contribution Waterfall" subtitle="From climatological base 62 kt to active forecast 115 kt">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={waterfall} margin={{ left: -8, right: 10, bottom: 60 }}>
            <CartesianGrid stroke="#241840" strokeDasharray="3 6" />
            <XAxis dataKey="name" tick={false} axisLine={{ stroke: '#322455' }} />
            <YAxis domain={[40, 160]} tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
            <Tooltip
              contentStyle={{ background: '#140D24', border: '1px solid #8B5CF655', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 12 }}
              formatter={(v, _n, item) => {
                const delta = Number((item as { payload?: { delta?: number } })?.payload?.delta ?? 0);
                return [`${delta >= 0 ? '+' : ''}${delta.toFixed(1)} kt`, 'contribution'];
              }}
            />
            {waterfall.map((w, i) => (
              <Bar
                key={i}
                dataKey={w.direction === 'weaken' ? 'end' : 'start'}
                data={[w]}
                fill="transparent"
                xAxisId={0}
              />
            ))}
            <Bar dataKey="end" radius={[3, 3, 0, 0]}>
              {waterfall.map((w, i) => (
                <Cell key={i} fill={w.delta >= 0 ? '#A855F7' : '#22D3EE'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="space-y-1">
          {waterfall.map((w, i) => (
            <div key={i} className="flex items-center justify-between font-mono text-[10px] text-slate-400">
              <span className="truncate">{w.name}</span>
              <span className={w.delta >= 0 ? 'text-violet-300' : 'text-cyan-300'}>{w.delta >= 0 ? '+' : ''}{w.delta.toFixed(1)} kt</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Why This Warning Triggered" subtitle="Plain-English rationale cards generated from the attribution pass" className="xl:col-span-2">
        <div className="grid gap-3 md:grid-cols-2">
          {(data?.narrative ?? ['Explainability engine loading…']).map((n, i) => (
            <div key={i} className="rounded-lg border border-violet-500/15 bg-obsidian-900/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
                {i % 2 === 0 ? <Brain size={13} /> : <MessageSquare size={13} />}
                Rationale {i + 1}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{n}</p>
              <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-300">
                <CircleCheck size={11} /> Consistent with active forecast step
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <Badge tone="violet">Attribution method: gradient × SHAP surrogate on demo weights</Badge>
        </div>
      </Panel>
    </div>
  );
}

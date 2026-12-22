import { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { Badge, Panel, StatusPill, SimBadge } from '../../components/ui';
import { useAppStore } from '../AppStore';
import { RotateCw, Send } from 'lucide-react';

const CHANNELS = ['SMS', 'CAP', 'VHF', 'PUSH', 'IVR'] as const;
const FUNNEL_STEPS = ['queued', 'sent', 'delivered', 'acked', 'failed'] as const;

export default function DeliveryTracking() {
  const { dispatch, addDispatch, simulateDispatch } = useAppStore();
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [auto, setAuto] = useState(false);

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(simulateDispatch, 2500);
    return () => clearInterval(t);
  }, [auto, simulateDispatch]);

  const filtered = dispatch.filter((d) => channelFilter === 'all' || d.channel === channelFilter);

  const funnel = FUNNEL_STEPS.map((s) => ({
    stage: s,
    count: dispatch.filter((d) => d.status === s).length,
    recipients: dispatch.filter((d) => d.status === s).reduce((a, d) => a + d.recipients, 0),
  }));

  const byChannel = CHANNELS.map((c) => {
    const rows = dispatch.filter((d) => d.channel === c);
    const delivered = rows.filter((d) => d.status === 'delivered' || d.status === 'acked').length;
    return { channel: c, total: rows.length, delivered, rate: rows.length ? Math.round((delivered / rows.length) * 100) : 0 };
  });

  const dispatchNew = () => {
    addDispatch({
      id: `d-${Date.now()}`,
      channel: CHANNELS[Math.floor(Math.random() * 4)],
      sector: 'Fishermen',
      zone: 'Machilipatnam coast',
      message: 'Escalation — orange to red alert broadcast VEGHA',
      severity: 'warning',
      status: 'queued',
      recipients: 5000 + Math.floor(Math.random() * 20000),
      createdAt: 'just now',
      retries: 0,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <Panel
          title="Delivery Funnel"
          subtitle="Records progressing through the pipeline (auto-simulation available)"
          right={
            <div className="flex gap-2">
              <button
                onClick={() => setAuto((a) => !a)}
                className={`rounded-md border px-2 py-1 text-[10px] font-medium ${auto ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200' : 'border-slate-600/40 text-slate-400'}`}
              >
                {auto ? 'AUTO ON' : 'AUTO OFF'}
              </button>
              <button onClick={simulateDispatch} className="rounded-md border border-violet-500/40 bg-violet-500/15 px-2 py-1 text-[10px] font-medium text-violet-200">
                <RotateCw size={11} className="mr-1 inline" /> TICK
              </button>
            </div>
          }
        >
          <ResponsiveContainer width="100%" height={170}>
            <AreaChart data={funnel}>
              <defs>
                <linearGradient id="funnelGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#241840" strokeDasharray="3 6" />
              <XAxis dataKey="stage" tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'JetBrains Mono' }} />
              <Tooltip contentStyle={{ background: '#140D24', border: '1px solid #8B5CF655', borderRadius: 8, fontFamily: 'JetBrains Mono', fontSize: 12 }} />
              <Area type="monotone" dataKey="count" stroke="#A855F7" strokeWidth={2} fill="url(#funnelGrad)" />
            </AreaChart>
          </ResponsiveContainer>
          <div className="mt-2 grid grid-cols-5 gap-1.5 text-center">
            {funnel.map((f) => (
              <div key={f.stage} className="rounded-lg border border-violet-500/10 bg-obsidian-900/60 py-1.5">
                <div className="font-mono text-sm font-bold text-slate-100">{f.count}</div>
                <div className="text-[9px] uppercase tracking-wider text-slate-500">{f.stage}</div>
                <div className="font-mono text-[9px] text-slate-500">{(f.recipients / 1000).toFixed(1)}k rcpt</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Channel Health" subtitle="Delivery rate by channel" right={<SimBadge />}>
          <div className="space-y-2">
            {byChannel.map((c) => (
              <div key={c.channel} className="flex items-center gap-3">
                <span className="w-10 font-mono text-[11px] font-semibold text-violet-300">{c.channel}</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-obsidian-700">
                  <div
                    className={`h-full rounded-full ${c.rate > 70 ? 'bg-emerald-400' : c.rate > 40 ? 'bg-amber-400' : 'bg-rose-400'}`}
                    style={{ width: `${c.rate}%` }}
                  />
                </div>
                <span className="w-20 text-right font-mono text-[10px] text-slate-400">
                  {c.delivered}/{c.total} · {c.rate}%
                </span>
              </div>
            ))}
          </div>
          <button
            onClick={dispatchNew}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25"
          >
            <Send size={13} /> Dispatch new broadcast
          </button>
        </Panel>
      </div>

      <Panel
        title="Dispatch Log"
        subtitle="Full send history with retry state"
        right={
          <div className="flex flex-wrap gap-1.5">
            {['all', ...CHANNELS].map((c) => (
              <button
                key={c}
                onClick={() => setChannelFilter(c)}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase ${channelFilter === c ? 'border-violet-500/40 bg-violet-500/15 text-violet-200' : 'border-slate-600/40 text-slate-500'}`}
              >
                {c}
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[11px]">
            <thead>
              <tr className="border-b border-violet-500/15 text-[10px] uppercase tracking-widest text-slate-500">
                <th className="pb-2 pr-3">Ch</th><th className="pb-2 pr-3">Sector</th><th className="pb-2 pr-3">Zone</th>
                <th className="pb-2 pr-3">Message</th><th className="pb-2 pr-3 text-right">Rcpts</th>
                <th className="pb-2 pr-3">Created</th><th className="pb-2 pr-3">Status</th><th className="pb-2">Retry</th>
              </tr>
            </thead>
            <tbody className="font-mono text-slate-300">
              {filtered.map((d) => (
                <tr key={d.id} className="border-b border-violet-500/5 hover:bg-violet-500/5">
                  <td className="py-2 pr-3 font-semibold text-violet-300">{d.channel}</td>
                  <td className="py-2 pr-3">{d.sector}</td>
                  <td className="py-2 pr-3">{d.zone}</td>
                  <td className="max-w-[240px] truncate py-2 pr-3 text-slate-400">{d.message}</td>
                  <td className="py-2 pr-3 text-right">{d.recipients.toLocaleString('en-IN')}</td>
                  <td className="py-2 pr-3 text-slate-500">{d.createdAt}</td>
                  <td className="py-2 pr-3"><StatusPill status={d.status} /></td>
                  <td className="py-2">
                    {d.status === 'failed' ? (
                      <button onClick={() => simulateDispatch()} className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-200">
                        retry ({d.retries})
                      </button>
                    ) : (
                      <span className="text-slate-600">{d.retries}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex gap-2">
          <Badge tone="violet">{filtered.length} records</Badge>
          <Badge tone="slate">Persisted to database (falls back to local demo if offline)</Badge>
        </div>
      </Panel>
    </div>
  );
}

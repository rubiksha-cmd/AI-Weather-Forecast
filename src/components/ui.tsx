// Shared command-center UI primitives
import type { ReactNode } from 'react';
import { AlertTriangle, Radio, ShieldCheck, SignalHigh, CircleAlert } from 'lucide-react';

export function Panel({
  title,
  subtitle,
  right,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`glass p-4 ${className}`}>
      {(title || right) && (
        <header className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-sm font-semibold tracking-wide text-slate-100">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-400">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Badge({
  tone = 'violet',
  children,
}: {
  tone?: 'violet' | 'amber' | 'orange' | 'green' | 'red' | 'cyan' | 'slate';
  children: ReactNode;
}) {
  const tones: Record<string, string> = {
    violet: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    orange: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    green: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    red: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    cyan: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    slate: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function SimBadge({ label = 'Simulated · Awaiting Backend Model' }: { label?: string }) {
  return (
    <Badge tone="amber">
      <SignalHigh size={11} /> {label}
    </Badge>
  );
}

export function LiveBadge() {
  return (
    <Badge tone="green">
      <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live telemetry
    </Badge>
  );
}

export function Metric({
  label,
  value,
  unit,
  tone = 'default',
  mono = true,
}: {
  label: string;
  value: string | number;
  unit?: string;
  tone?: 'default' | 'amber' | 'violet' | 'green' | 'red';
  mono?: boolean;
}) {
  const tones: Record<string, string> = {
    default: 'text-slate-100',
    amber: 'text-amber-300',
    violet: 'text-violet-300',
    green: 'text-emerald-300',
    red: 'text-rose-300',
  };
  return (
    <div className="rounded-lg border border-violet-500/10 bg-obsidian-900/60 px-3 py-2">
      <div className="text-[10px] font-medium uppercase tracking-widest text-slate-500">{label}</div>
      <div className={`mt-0.5 ${mono ? 'font-mono' : ''} text-lg font-semibold ${tones[tone]}`}>
        {value}
        {unit && <span className="ml-1 text-[11px] font-normal text-slate-400">{unit}</span>}
      </div>
    </div>
  );
}

export function Gauge({
  value,
  label,
  sublabel,
}: {
  value: number; // 0-100
  label: string;
  sublabel?: string;
}) {
  const angle = (Math.min(100, Math.max(0, value)) / 100) * 180;
  const color = value > 66 ? '#FF4757' : value > 33 ? '#FFB020' : '#34D399';
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 70" className="w-44">
        <path d="M 12 64 A 48 48 0 0 1 108 64" fill="none" stroke="#241840" strokeWidth="10" strokeLinecap="round" />
        <path
          d="M 12 64 A 48 48 0 0 1 108 64"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(angle / 180) * 151} 151`}
          style={{ filter: `drop-shadow(0 0 6px ${color})`, transition: 'stroke-dasharray 0.6s ease' }}
        />
        <text x="60" y="56" textAnchor="middle" className="fill-slate-100 font-mono" fontSize="20" fontWeight="700">
          {Math.round(value)}%
        </text>
      </svg>
      <div className="text-xs font-semibold text-slate-200">{label}</div>
      {sublabel && <div className="mt-0.5 text-[10px] text-slate-500">{sublabel}</div>}
    </div>
  );
}

export function SeverityIcon({ severity }: { severity: string }) {
  if (severity === 'warning') return <CircleAlert size={14} className="text-rose-400" />;
  if (severity === 'watch') return <AlertTriangle size={14} className="text-amber-300" />;
  return <Radio size={14} className="text-cyan-300" />;
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, { tone: 'violet' | 'amber' | 'green' | 'red' | 'cyan' | 'slate'; icon: ReactNode }> = {
    queued: { tone: 'slate', icon: <Radio size={11} /> },
    sent: { tone: 'cyan', icon: <SignalHigh size={11} /> },
    delivered: { tone: 'violet', icon: <ShieldCheck size={11} /> },
    acked: { tone: 'green', icon: <ShieldCheck size={11} /> },
    failed: { tone: 'red', icon: <CircleAlert size={11} /> },
  };
  const cfg = map[status] ?? map.queued;
  return (
    <Badge tone={cfg.tone}>
      {cfg.icon} {status}
    </Badge>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <div className="mb-4">
      <div className="mb-1.5 flex items-baseline justify-between">
        <label className="text-xs font-medium text-slate-300">
          {label}
          {hint && <span className="ml-2 text-[10px] text-slate-500">{hint}</span>}
        </label>
        <span className="font-mono text-xs font-semibold text-violet-300">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-violet-500/25 bg-obsidian-900/40 px-4 py-6 text-center text-xs text-slate-400">
      {children}
    </div>
  );
}

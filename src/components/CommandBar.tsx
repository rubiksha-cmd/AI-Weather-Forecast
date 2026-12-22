import { useAppStore } from '../modules/AppStore';
import { SimBadge } from './ui';
import { FEATURE_REGISTRY } from '../modules/featureRegistry';
import { Tornado, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function CommandBar() {
  const { workspace, setWorkspace } = useAppStore();
  const active = FEATURE_REGISTRY.find((f) => f.id === workspace) ?? FEATURE_REGISTRY[0];
  const [clock, setClock] = useState(new Date().toISOString().slice(11, 19) + ' UTC');

  useEffect(() => {
    const t = setInterval(() => setClock(new Date().toISOString().slice(11, 19) + ' UTC'), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="flex items-center gap-3 border-b border-violet-500/15 bg-obsidian-900/80 px-4 py-2 backdrop-blur-md">
      <div className="flex items-center gap-2 md:hidden">
        <Tornado size={18} className="text-violet-300" />
      </div>
      <label className="relative flex items-center gap-2 rounded-lg border border-violet-500/25 bg-obsidian-850 px-3 py-1.5">
        <span className="hidden text-[10px] font-semibold uppercase tracking-widest text-slate-500 sm:inline">Workspace</span>
        <select
          value={workspace}
          onChange={(e) => setWorkspace(e.target.value)}
          className="cursor-pointer appearance-none bg-transparent pr-6 text-xs font-semibold text-slate-100 outline-none"
        >
          {FEATURE_REGISTRY.map((f) => (
            <option key={f.id} value={f.id} className="bg-obsidian-850">
              {f.shortTitle}
            </option>
          ))}
        </select>
        <ChevronDown size={13} className="pointer-events-none absolute right-2 text-slate-500" />
      </label>
      <div className="ml-auto flex items-center gap-3">
        <SimBadge />
        <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">{clock}</span>
      </div>
    </header>
  );
}

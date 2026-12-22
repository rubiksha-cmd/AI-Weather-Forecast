import { useAppStore } from '../modules/AppStore';
import { FEATURE_REGISTRY, GROUP_LABELS, type FeatureModule } from '../modules/featureRegistry';
import {
  Route, Gauge, MapPin, Anchor, Brain, SlidersHorizontal, TriangleAlert,
  Volume2, Send, ClipboardCheck, Database, Layers, Tornado,
} from 'lucide-react';

const ICONS: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  route: Route, gauge: Gauge, 'map-pin': MapPin, anchor: Anchor, brain: Brain,
  'sliders-horizontal': SlidersHorizontal, 'triangle-alert': TriangleAlert,
  'volume-2': Volume2, send: Send, 'clipboard-check': ClipboardCheck,
  database: Database, layers: Layers,
};

export default function Rail() {
  const { workspace, setWorkspace } = useAppStore();
  const groups = ['operations', 'intelligence', 'studio'] as const;

  return (
    <aside className="hidden w-14 shrink-0 flex-col items-center gap-1 border-r border-violet-500/15 bg-obsidian-900/70 py-3 md:flex xl:w-52 xl:items-stretch xl:px-3">
      <div className="mb-3 flex items-center gap-2 xl:px-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300 shadow-glow-violet">
          <Tornado size={20} />
        </div>
        <div className="hidden xl:block">
          <div className="text-sm font-bold tracking-tight text-slate-50">KORAK SPACE</div>
          <div className="font-mono text-[9px] uppercase tracking-widest text-violet-400">Cyclone Command</div>
        </div>
      </div>

      {groups.map((g) => (
        <div key={g} className="w-full">
          <div className="hidden px-2 pb-1 pt-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-600 xl:block">
            {GROUP_LABELS[g]}
          </div>
          {FEATURE_REGISTRY.filter((f: FeatureModule) => f.group === g).map((f) => {
            const Icon = ICONS[f.icon] ?? Route;
            const activeItem = workspace === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setWorkspace(f.id)}
                title={f.title}
                className={`mb-0.5 flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs transition-colors ${
                  activeItem
                    ? 'bg-violet-500/20 text-violet-200 shadow-glow-violet'
                    : 'text-slate-400 hover:bg-violet-500/10 hover:text-slate-200'
                }`}
              >
                <Icon size={16} className={activeItem ? 'text-violet-300' : ''} />
                <span className="hidden truncate xl:inline">{f.shortTitle}</span>
              </button>
            );
          })}
        </div>
      ))}
    </aside>
  );
}

import { AppStoreProvider, useAppStore } from './modules/AppStore';
import { FEATURE_REGISTRY, GROUP_LABELS } from './modules/featureRegistry';
import Rail from './components/Rail';
import CommandBar from './components/CommandBar';
import WorkspaceHost from './components/WorkspaceHost';
import { WindPredictorCard } from './components/WindPredictorCard';

function Shell() {
  const { workspace } = useAppStore();
  const active = FEATURE_REGISTRY.find((f) => f.id === workspace) ?? FEATURE_REGISTRY[0];
  return (
    <div className="radar-grid flex h-screen w-full overflow-hidden bg-obsidian-950">
      <Rail />
      <div className="flex min-w-0 flex-1 flex-col">
        <CommandBar />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="text-lg font-bold tracking-tight text-slate-50">{active.title}</h2>
            <p className="text-xs text-slate-400">{active.description}</p>
          </div>
          <WorkspaceHost />
          <div className="mt-6">
            <WindPredictorCard />
          </div>
        </main>
        <footer className="flex items-center justify-between border-t border-violet-500/10 bg-obsidian-900/60 px-4 py-1.5 font-mono text-[10px] text-slate-500">
          <span>KORAK SPACE v1.0 · INDIA CYCLONE INTELLIGENCE</span>
          <span className="hidden sm:inline">
            MODULES: {FEATURE_REGISTRY.length} · GROUPS: {Object.keys(GROUP_LABELS).length} · {new Date().toISOString().slice(0, 10)}
          </span>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppStoreProvider>
      <Shell />
    </AppStoreProvider>
  );
}

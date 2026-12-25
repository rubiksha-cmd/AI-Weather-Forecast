import { useCallback, useMemo, useRef, useState } from 'react';
import { Badge, EmptyHint, Metric, Panel, SimBadge } from '../../components/ui';
import type { DatasetColumnStats, ModelVersion, TrainingMetrics } from '../types';
import { getActivePlugin, registerPlugin, type ModelPlugin, type TrainPayload } from '../../services/modelEngine';
import { supabase } from '../../services/supabaseClient';
import {
  BrainCircuit, CloudUpload, Database, FileSpreadsheet, FlaskConical, Play, Save, Trash2,
} from 'lucide-react';

const ROLE_OPTIONS = ['time', 'latitude', 'longitude', 'level_hpa', 'u', 'v', 'wind_speed', 't', 'z', 'ignore'];

function autoRole(col: string): string {
  const c = col.toLowerCase();
  if (/time|date|valid_time/.test(c)) return 'time';
  if (/^lat/.test(c)) return 'latitude';
  if (/^lon/.test(c)) return 'longitude';
  if (/level|press|hpa/.test(c)) return 'level_hpa';
  if (/wind|wind_kt|ws/.test(c)) return 'wind_speed';
  if (/^u$|_u$|ugrd/.test(c)) return 'u';
  if (/^v$|_v$|vgrd/.test(c)) return 'v';
  if (/^t$|temp/.test(c)) return 't';
  if (/^z$|geopot/.test(c)) return 'z';
  return 'ignore';
}

const ALGORITHMS = [
  { id: 'gradient-boosting', label: 'Gradient Boosting Preset' },
  { id: 'sequence-lstm', label: 'Sequence/LSTM Preset' },
  { id: 'custom-hook', label: 'Custom Algorithm Hook' },
  { id: 'webhook-fastapi', label: 'Webhook / FastAPI Endpoint' },
] as const;

type Loaded = { name: string; rows: number; columns: string[]; preview: Record<string, unknown>[]; stats: DatasetColumnStats[] };

const BUNDLED_DATASETS = [
  { name: 'ind-dataset.xlsx', label: 'India Weather Dataset', description: 'Surface grid · 3,965 rows' },
  { name: 'ind-dataset2.xlsx', label: 'India Weather Dataset 2', description: '825 hPa level · 3,965 rows' },
  { name: 'data4t.xlsx', label: 'Cleaned Weather Grid', description: 'Cleaned surface grid · 1,682 rows' },
  { name: 'data3.csv.xlsx', label: 'North Indian Cyclone Tracks', description: 'IBTrACS cleaned tracks · 10,123 rows' },
] as const;

export default function DatasetStudio() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [columnMap, setColumnMap] = useState<Record<string, string>>({});
  const [split, setSplit] = useState(20);
  const [algorithm, setAlgorithm] = useState<TrainPayload['algorithm']>('gradient-boosting');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [trainingCode, setTrainingCode] = useState('');
  const [dragging, setDragging] = useState(false);
  const [training, setTraining] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<TrainingMetrics | null>(null);
  const [versions, setVersions] = useState<ModelVersion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [bundledLoading, setBundledLoading] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadWorkbook = useCallback(async (name: string, buf: ArrayBuffer) => {
    setError(null);
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null });
      if (!json.length) throw new Error('No rows found in the first sheet');
      const columns = Object.keys(json[0]);
      const stats: DatasetColumnStats[] = columns.map((c) => {
        const vals = json.slice(0, 200).map((r) => r[c]);
        const missing = vals.filter((v) => v === null || v === undefined || v === '').length;
        const numeric = vals.filter((v) => typeof v === 'number' || (typeof v === 'string' && v !== '' && !isNaN(Number(v)))).length;
        return {
          column: c,
          mappedRole: autoRole(c),
          missing,
          dtype: numeric > vals.length * 0.7 ? 'numeric' : /time|date/i.test(c) ? 'time' : 'text',
          sample: vals.slice(0, 3).map((v) => String(v ?? '—')),
        };
      });
      const map: Record<string, string> = {};
      columns.forEach((c) => (map[c] = autoRole(c)));
      setColumnMap(map);
      setLoaded({ name, rows: json.length, columns, preview: json.slice(0, 6), stats });
    } catch (e) {
      setError(`Could not read the file: ${(e as Error).message}. Supported: .csv and .xlsx exported from your India weather pipeline.`);
    }
  }, []);

  const parseFile = useCallback(async (file: File) => {
    await loadWorkbook(file.name, await file.arrayBuffer());
  }, [loadWorkbook]);

  const loadBundled = useCallback(async (dataset: (typeof BUNDLED_DATASETS)[number]) => {
    setBundledLoading(dataset.name);
    setError(null);
    try {
      const response = await fetch(`/datasets/${encodeURIComponent(dataset.name)}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await loadWorkbook(dataset.name, await response.arrayBuffer());
    } catch (e) {
      setError(`Could not load bundled dataset: ${(e as Error).message}`);
    } finally {
      setBundledLoading(null);
    }
  }, [loadWorkbook]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) parseFile(f);
  };

  const train = async () => {
    if (!loaded) return;
    setTraining(true);
    setLogs([]);
    setMetrics(null);
    try {
      const plugin = getActivePlugin();
      const result = await plugin.train({
        datasetName: loaded.name,
        rows: loaded.rows,
        columns: loaded.columns,
        columnMap,
        split: split / 100,
        algorithm,
        webhookUrl: webhookUrl || undefined,
        trainingCode: trainingCode || undefined,
      });
      setLogs(result.logs);
      setMetrics(result.metrics);
      setVersions((v) => [result.version, ...v]);
      const { error: dbErr } = await (supabase
        ? supabase.from('model_versions').insert({
            name: result.version.name,
            algorithm: result.version.algorithm,
            dataset_name: result.version.datasetName,
            rows_count: result.version.rowsCount,
            features: result.version.features,
            metrics: result.version.metrics,
            config: result.version.config,
            status: 'trained',
          })
        : Promise.resolve({ error: new Error('no database connection') as { message: string } }));
      if (dbErr) console.warn('model_versions insert failed, kept locally', dbErr.message);
    } catch (e) {
      setLogs((l) => [...l, `[error] ${(e as Error).message}`]);
    } finally {
      setTraining(false);
    }
  };

  const saveVersion = async (v: ModelVersion) => {
    setVersions((prev) => prev.map((x) => (x.id === v.id ? { ...x, status: 'trained' } : x)));
  };

  const deleteVersion = (id: string) => setVersions((prev) => prev.filter((v) => v.id !== id));

  const mappedRoles = useMemo(() => Object.values(columnMap).filter((r) => r !== 'ignore'), [columnMap]);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
      <div className="flex flex-col gap-4">
        <Panel
          title="Dataset Ingest"
          subtitle="Drag & drop your exported India weather sheet (.csv / .xlsx — latitude, longitude, time, level_hpa, u, v, wind_speed, t, z)"
          right={<Badge tone="cyan"><FileSpreadsheet size={11} /> SheetJS engine</Badge>}
        >
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => fileRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
              dragging ? 'border-violet-400 bg-violet-500/10' : 'border-violet-500/25 bg-obsidian-900/40 hover:border-violet-500/50'
            }`}
          >
            <CloudUpload size={28} className="mb-2 text-violet-300" />
            <p className="text-xs font-medium text-slate-200">{loaded ? loaded.name : 'Drop CSV / Excel file here, or click to browse'}</p>
            {loaded && <p className="mt-1 font-mono text-[10px] text-slate-500">{loaded.rows.toLocaleString('en-IN')} rows · {loaded.columns.length} columns</p>}
            <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" hidden onChange={(e) => e.target.files?.[0] && parseFile(e.target.files[0])} />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {BUNDLED_DATASETS.map((dataset) => (
              <button
                key={dataset.name}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void loadBundled(dataset);
                }}
                disabled={bundledLoading !== null}
                className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-left transition-colors hover:border-cyan-400/40 hover:bg-cyan-500/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Database size={14} className="shrink-0 text-cyan-300" />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold text-slate-200">{bundledLoading === dataset.name ? 'Loading…' : dataset.label}</span>
                  <span className="block text-[9px] text-slate-500">{dataset.description}</span>
                </span>
              </button>
            ))}
          </div>
          {error && <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">{error}</p>}
        </Panel>

        {loaded && (
          <Panel title="Column Auto-Mapping" subtitle="Roles detected from header names — override any column before training">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-violet-500/15 text-[10px] uppercase tracking-widest text-slate-500">
                    <th className="pb-2 pr-3">Column</th><th className="pb-2 pr-3">Role</th><th className="pb-2 pr-3 text-right">Missing</th>
                    <th className="pb-2 pr-3">Type</th><th className="pb-2">Sample</th>
                  </tr>
                </thead>
                <tbody>
                  {loaded.stats.map((s) => (
                    <tr key={s.column} className="border-b border-violet-500/5">
                      <td className="py-1.5 pr-3 font-mono text-slate-200">{s.column}</td>
                      <td className="py-1.5 pr-3">
                        <select
                          value={columnMap[s.column] ?? 'ignore'}
                          onChange={(e) => setColumnMap((m) => ({ ...m, [s.column]: e.target.value }))}
                          className="cursor-pointer rounded border border-violet-500/25 bg-obsidian-900 px-2 py-0.5 text-[11px] text-violet-200 outline-none"
                        >
                          {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      </td>
                      <td className={`py-1.5 pr-3 text-right font-mono ${s.missing > 0 ? 'text-amber-300' : 'text-slate-500'}`}>{s.missing}</td>
                      <td className="py-1.5 pr-3 font-mono text-slate-400">{s.dtype}</td>
                      <td className="py-1.5 font-mono text-[10px] text-slate-500">{s.sample.join(' · ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {loaded && (
          <Panel title="Sample Rows" subtitle="First 6 rows as parsed">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[10px] text-slate-300">
                <thead>
                  <tr className="text-slate-500">
                    {loaded.columns.map((c) => <th key={c} className="pb-1 pr-3">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {loaded.preview.map((row, i) => (
                    <tr key={i} className="border-t border-violet-500/10">
                      {loaded.columns.map((c) => <td key={c} className="py-1 pr-3">{String(row[c] ?? '—').slice(0, 14)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {!loaded && (
          <Panel title="Expected Schema" subtitle="Typical India weather export the studio auto-maps">
            <div className="flex flex-wrap gap-2 font-mono text-[10px]">
              {['time', 'latitude', 'longitude', 'level_hpa', 'u', 'v', 'wind_speed', 't', 'z'].map((c) => (
                <span key={c} className="rounded bg-obsidian-900 px-2 py-1 text-cyan-300">{c}</span>
              ))}
            </div>
          </Panel>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="BYO-Algorithm Trainer" right={<SimBadge label="Demo weights · swap via ModelPlugin" />}>
          <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Train / validation split</label>
          <div className="mb-3 flex items-center gap-3">
            <input type="range" min={10} max={40} value={split} onChange={(e) => setSplit(Number(e.target.value))} className="flex-1" />
            <span className="w-28 font-mono text-[11px] text-violet-300">{100 - split}/{split}</span>
          </div>

          <label className="mb-1 block text-[10px] uppercase tracking-widest text-slate-500">Algorithm adapter</label>
          <div className="mb-3 space-y-1.5">
            {ALGORITHMS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAlgorithm(a.id)}
                className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-[11px] ${
                  algorithm === a.id ? 'border-violet-500/50 bg-violet-500/15 text-violet-200' : 'border-violet-500/10 bg-obsidian-900/50 text-slate-400 hover:border-violet-500/30'
                }`}
              >
                <BrainCircuit size={13} className={algorithm === a.id ? 'text-violet-300' : 'text-slate-600'} />
                {a.label}
              </button>
            ))}
          </div>

          {algorithm === 'webhook-fastapi' && (
            <input
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-fastapi.example.com/api/train"
              className="mb-3 w-full rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2 font-mono text-[11px] text-slate-200 outline-none focus:border-violet-500/50"
            />
          )}
          {algorithm === 'custom-hook' && (
            <textarea
              value={trainingCode}
              onChange={(e) => setTrainingCode(e.target.value)}
              rows={4}
              placeholder="// Paste your own training/inference hook — shipped to the plugin payload"
              className="mb-3 w-full resize-none rounded-lg border border-violet-500/25 bg-obsidian-900 px-3 py-2 font-mono text-[10px] text-slate-200 outline-none focus:border-violet-500/50"
            />
          )}

          <button
            onClick={train}
            disabled={!loaded || training || mappedRoles.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 py-2.5 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play size={13} /> {training ? 'Training…' : 'Train model'}
          </button>
          {!loaded && <p className="mt-2 text-center text-[10px] text-slate-500">Load a dataset first</p>}
        </Panel>

        {(training || logs.length > 0) && (
          <Panel title="Training Console" right={<FlaskConical size={14} className="text-violet-300" />}>
            <div className="max-h-44 overflow-y-auto rounded-lg bg-obsidian-950/80 p-3 font-mono text-[10px] leading-relaxed text-emerald-300">
              {logs.map((l, i) => <div key={i}>{l}</div>)}
              {training && <div className="text-violet-300">▍</div>}
            </div>
            {metrics && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Metric label="RMSE" value={metrics.rmse} tone="amber" />
                <Metric label="MAE" value={metrics.mae} tone="violet" />
                <Metric label="RI F1" value={metrics.riF1} tone="green" />
                <Metric label="Track error" value={metrics.trackErrorKm} unit="km" tone="amber" />
              </div>
            )}
          </Panel>
        )}

        <Panel title="Saved Model Versions" subtitle="Persisted to database + local registry">
          {versions.length === 0 && <EmptyHint>No models trained yet in this session. Train one above — versions are saved to the model registry.</EmptyHint>}
          <div className="space-y-2">
            {versions.map((v) => (
              <div key={v.id} className="rounded-lg border border-violet-500/15 bg-obsidian-900/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[11px] font-semibold text-slate-200">{v.name}</span>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => saveVersion(v)} title="Pin version" className="rounded border border-emerald-500/30 p-1 text-emerald-300"><Save size={11} /></button>
                    <button onClick={() => deleteVersion(v.id)} title="Delete" className="rounded border border-rose-500/30 p-1 text-rose-300"><Trash2 size={11} /></button>
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone="violet">{v.algorithm}</Badge>
                  <Badge tone="slate">{v.rowsCount.toLocaleString('en-IN')} rows</Badge>
                  <Badge tone="amber">RMSE {v.metrics.rmse}</Badge>
                  <Badge tone="cyan">TE {v.metrics.trackErrorKm} km</Badge>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Backend Swap" subtitle="Point the app at your own Python service in one call">
          <code className="block rounded-lg bg-obsidian-950/80 p-3 font-mono text-[10px] leading-relaxed text-cyan-300">
            {`import { registerPlugin, FastApiPlugin } from '@/services/modelEngine';`}<br />
            {`registerPlugin(new FastApiPlugin('https://your-uvicorn-host'));`}
          </code>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Your FastAPI service should expose /api/train, /api/predict, /api/explain, /api/simulate. Every workspace reads through the same ModelPlugin interface, so no UI changes are needed.
          </p>
        </Panel>
      </div>
    </div>
  );
}

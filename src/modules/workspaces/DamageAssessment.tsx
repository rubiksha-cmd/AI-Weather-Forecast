import { useMemo, useRef, useState } from 'react';
import { Badge, Metric, Panel, SimBadge } from '../../components/ui';
import IndiaCycloneMap from '../../components/IndiaCycloneMap';
import { SEED_DAMAGE } from '../seedData';
import { useAppStore } from '../AppStore';
import { Download, FileJson, Upload } from 'lucide-react';

// Synthetic before/after radar-style tiles drawn on canvas
function SyntheticTile({ mode, seed }: { mode: 'before' | 'after'; seed: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draw = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return;
    canvasRef.current = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { width: w, height: h } = canvas;
    ctx.fillStyle = mode === 'before' ? '#07180f' : '#160b0b';
    ctx.fillRect(0, 0, w, h);
    // grid
    ctx.strokeStyle = 'rgba(139,92,246,0.15)';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo((i / 10) * w, 0); ctx.lineTo((i / 10) * w, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (i / 10) * h); ctx.lineTo(w, (i / 10) * h); ctx.stroke();
    }
    // river
    ctx.strokeStyle = '#155e75'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, h * 0.7);
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, h * 0.7 + Math.sin(x / 60 + seed) * 22);
    ctx.stroke();
    // vegetation patches
    for (let i = 0; i < 26; i++) {
      const x = (i * 71 + seed * 13) % w;
      const y = (i * 43 + seed * 29) % h;
      const r = 10 + ((i * seed * 7) % 26);
      const g = mode === 'before' ? 90 + (i * 7) % 70 : 30 + (i * 5) % 35;
      ctx.fillStyle = `rgba(${mode === 'before' ? '40,110,60' : '80,60,40'},${0.5 + (i % 3) * 0.15})`;
      ctx.fillStyle = `rgb(${mode === 'before' ? 30 + (i * 3) % 30 : 70 + (i * 4) % 40},${g},${mode === 'before' ? 50 : 35})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // storm scar on after
    if (mode === 'after') {
      const grad = ctx.createRadialGradient(w * 0.45, h * 0.42, 8, w * 0.45, h * 0.42, w * 0.4);
      grad.addColorStop(0, 'rgba(120,60,30,0.85)');
      grad.addColorStop(1, 'rgba(120,60,30,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '10px JetBrains Mono';
    ctx.fillText(mode === 'before' ? 'PRE-STORM · SENTINEL-1 (SYNTHETIC)' : 'POST-STORM · SENTINEL-1 (SYNTHETIC)', 8, 14);
  };
  return <canvas ref={(c) => draw(c)} className="h-full w-full" style={{ imageRendering: 'pixelated' }} />;
}

export default function DamageAssessment() {
  const [split, setSplit] = useState(50);
  const [uploaded, setUploaded] = useState<{ before?: string; after?: string }>({});
  const { images } = useAppStore();
  const beforeRef = useRef<HTMLInputElement>(null);
  const afterRef = useRef<HTMLInputElement>(null);

  const totals = useMemo(() => {
    const pop = SEED_DAMAGE.reduce((a, w) => a + w.population, 0);
    const b = SEED_DAMAGE.reduce((a, w) => a + w.buildingsDamaged, 0);
    const p = SEED_DAMAGE.reduce((a, w) => a + w.powerOutages, 0);
    const severe = SEED_DAMAGE.filter((w) => w.waterlogging === 'severe').length;
    return { pop, b, p, severe };
  }, []);

  const exportJson = () => {
    const report = { generatedAt: new Date().toISOString(), storm: 'VEGHA (Simulated)', wards: SEED_DAMAGE, totals };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'korak-damage-report.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportCsv = () => {
    const header = 'district,ward,population,buildings_damaged,buildings_percent,vegetation_loss,power_outages,waterlogging,ndvi_delta\n';
    const rows = SEED_DAMAGE.map((w) => `${w.district},${w.ward},${w.population},${w.buildingsDamaged},${w.buildingsPercent},${w.vegetationLoss},${w.powerOutages},${w.waterlogging},${w.ndviDelta}`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'korak-damage-report.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const pickFile = (slot: 'before' | 'after') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setUploaded((u) => ({ ...u, [slot]: String(reader.result) }));
    reader.readAsDataURL(f);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
      <div className="flex flex-col gap-4">
        <Panel
          title="Before / After Imagery"
          subtitle="Drag the divider — synthetic radar tiles used until real imagery is uploaded"
          right={<SimBadge label="Synthetic tiles · upload real imagery" />}
        >
          <div className="relative aspect-[16/9] w-full select-none overflow-hidden rounded-lg border border-violet-500/20">
            <div className="absolute inset-0">
              {uploaded.before ? <img src={uploaded.before} alt="Before" className="h-full w-full object-cover" /> : <SyntheticTile mode="before" seed={2} />}
            </div>
            <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
              {uploaded.after ? <img src={uploaded.after} alt="After" className="h-full w-full object-cover" /> : <SyntheticTile mode="after" seed={5} />}
            </div>
            <div className="absolute inset-y-0 w-0.5 cursor-ew-resize bg-violet-400" style={{ left: `${split}%` }} />
            <input
              type="range"
              min={0}
              max={100}
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
              className="absolute inset-x-0 bottom-3 mx-auto w-2/3"
              aria-label="Before/after slider"
            />
            <span className="absolute left-2 top-2 rounded bg-obsidian-950/80 px-2 py-0.5 font-mono text-[10px] text-emerald-300">BEFORE</span>
            <span className="absolute right-2 top-2 rounded bg-obsidian-950/80 px-2 py-0.5 font-mono text-[10px] text-rose-300">AFTER</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => beforeRef.current?.click()} className="flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-obsidian-900 px-3 py-1.5 text-[11px] text-slate-200 hover:border-violet-500/60">
              <Upload size={12} /> Upload BEFORE image
            </button>
            <button onClick={() => afterRef.current?.click()} className="flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-obsidian-900 px-3 py-1.5 text-[11px] text-slate-200 hover:border-violet-500/60">
              <Upload size={12} /> Upload AFTER image
            </button>
            <input ref={beforeRef} type="file" accept="image/*" hidden onChange={pickFile('before')} />
            <input ref={afterRef} type="file" accept="image/*" hidden onChange={pickFile('after')} />
            {images.length > 0 && (
              <span className="rounded-lg border border-slate-600/40 px-3 py-1.5 text-[11px] text-slate-400">
                {images.length} asset{images.length > 1 ? 's' : ''} available in Geo Media manager
              </span>
            )}
          </div>
        </Panel>

        <IndiaCycloneMap
          impactWards={SEED_DAMAGE.map((w) => ({ id: w.id, lat: w.lat, lon: w.lon, name: w.ward, buildingsPercent: w.buildingsPercent }))}
          height="300px"
        />
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Impact Totals" right={<SimBadge />}>
          <div className="grid grid-cols-2 gap-2">
            <Metric label="Population hit" value={(totals.pop / 1000).toFixed(0)} unit="k" tone="amber" />
            <Metric label="Buildings damaged" value={totals.b.toLocaleString('en-IN')} tone="red" />
            <Metric label="Power outages" value={(totals.p / 1000).toFixed(1)} unit="k" tone="violet" />
            <Metric label="Severe flooding wards" value={totals.severe} tone="red" />
          </div>
        </Panel>

        <Panel title="Ward / District Impact Table" subtitle="Ranked by buildings damaged %">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="border-b border-violet-500/15 text-[10px] uppercase tracking-widest text-slate-500">
                  <th className="pb-2 pr-2">Ward</th><th className="pb-2 pr-2 text-right">Bldg %</th>
                  <th className="pb-2 pr-2 text-right">NDVI Δ</th><th className="pb-2 text-right">Flood</th>
                </tr>
              </thead>
              <tbody>
                {[...SEED_DAMAGE].sort((a, b) => b.buildingsPercent - a.buildingsPercent).map((w) => (
                  <tr key={w.id} className="border-b border-violet-500/5 text-slate-300">
                    <td className="py-1.5 pr-2">{w.ward}<span className="block text-[9px] text-slate-500">{w.district}</span></td>
                    <td className="py-1.5 pr-2 text-right font-mono">
                      <span className={w.buildingsPercent > 30 ? 'text-rose-300' : w.buildingsPercent > 15 ? 'text-orange-300' : 'text-amber-300'}>{w.buildingsPercent}%</span>
                    </td>
                    <td className="py-1.5 pr-2 text-right font-mono text-cyan-300">{w.ndviDelta.toFixed(2)}</td>
                    <td className="py-1.5 text-right">
                      <Badge tone={w.waterlogging === 'severe' ? 'red' : w.waterlogging === 'moderate' ? 'amber' : 'slate'}>{w.waterlogging}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Incident Report Export">
          <div className="flex gap-2">
            <button onClick={exportJson} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25">
              <FileJson size={14} /> Export JSON
            </button>
            <button onClick={exportCsv} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/15 py-2.5 text-xs font-semibold text-violet-200 hover:bg-violet-500/25">
              <Download size={14} /> Export CSV
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

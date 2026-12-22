import { useRef, useState } from 'react';
import { Badge, EmptyHint, Panel, SimBadge } from '../../components/ui';
import { useAppStore } from '../AppStore';
import type { ImageAsset } from '../types';
import { Eye, Image as ImageIcon, Layers, Map as MapIcon, Satellite, Trash2, Upload } from 'lucide-react';

const CURATED: (ImageAsset & { description: string })[] = [
  { id: 'c1', name: 'INSAT-3DR — Bay of Bengal sector (vis)', kind: 'satellite', description: 'Full-disk visible channel, 30-min cadence — cyclone class lookup', synthetic: true },
  { id: 'c2', name: 'Cyclone Vegha — enhanced IR composite', kind: 'radar', description: 'Color-enhanced IR with Dvorak BD curve overlay', synthetic: true },
  { id: 'c3', name: 'DWR Chennai — PPI reflectivity', kind: 'radar', description: 'Doppler weather radar plan-position indicator, 0.5° elevation', synthetic: true },
  { id: 'c4', name: 'Maddox-style RGB — AP coast', kind: 'optical', description: 'Sandwich RGB highlighting overshooting tops near landfall', synthetic: true },
  { id: 'c5', name: 'Coastal cam — Machilipatnam harbour', kind: 'coastal', description: 'Last light coastal surveillance frame before port closure', synthetic: true },
  { id: 'c6', name: 'Ocean colour & SST — NIO basin', kind: 'satellite', description: 'Sea-surface temperature front detection along track', synthetic: true },
];

const KIND_TONE: Record<ImageAsset['kind'], 'violet' | 'amber' | 'cyan' | 'green'> = {
  satellite: 'violet', radar: 'amber', optical: 'cyan', coastal: 'green',
};

// Deterministic synthetic radar preview (canvas SVG data-URI)
function syntheticPreview(seed: number, label: string): string {
  const hue = 250 + ((seed * 47) % 40);
  let blobs = '';
  for (let i = 0; i < 7; i++) {
    const r = 18 + ((seed * (i + 3)) % 40);
    const x = 90 + Math.cos(i * 1.3 + seed) * (30 + i * 9);
    const y = 75 + Math.sin(i * 1.7 + seed) * (22 + i * 6);
    blobs += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r}" fill="hsl(${hue + i * 6},70%,${45 + i * 4}%)" opacity="0.35"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="150">
    <rect width="240" height="150" fill="#0d0918"/>
    ${[30, 60, 90, 120].map((y) => `<line x1="0" y1="${y}" x2="240" y2="${y}" stroke="#8B5CF612"/>`).join('')}
    ${[40, 80, 120, 160, 200].map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="150" stroke="#8B5CF612"/>`).join('')}
    ${blobs}
    <path d="M 40 130 A 70 70 0 0 1 180 130" fill="none" stroke="#22D3EE55" stroke-dasharray="3 4"/>
    <text x="8" y="140" fill="#94A3B8" font-family="JetBrains Mono" font-size="8">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function GeoMediaManager() {
  const { layerDefs, toggleLayer, setCustomGeo, customGeoName, images, addImage, removeImage } = useAppStore();
  const [geoError, setGeoError] = useState<string | null>(null);
  const [preview, setPreview] = useState<(ImageAsset & { description?: string }) | null>(null);
  const geoRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLInputElement>(null);

  const onGeoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setGeoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const fc = JSON.parse(String(reader.result));
        if (fc.type !== 'FeatureCollection' && fc.type !== 'Feature') throw new Error('not a GeoJSON FeatureCollection/Feature');
        setCustomGeo(f.name, fc);
      } catch (err) {
        setGeoError(`${f.name} is not valid GeoJSON — export as FeatureCollection (e.g. from DataMeet / Survey of India shapefiles).`);
      }
    };
    reader.readAsText(f);
  };

  const onImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((f) => {
      const reader = new FileReader();
      reader.onload = () => {
        addImage({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: f.name,
          kind: /radar/i.test(f.name) ? 'radar' : /coast|cam/i.test(f.name) ? 'coastal' : 'satellite',
          src: String(reader.result),
          uploadedAt: new Date().toISOString(),
        });
      };
      reader.readAsDataURL(f);
    });
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="India GeoJSON Layer Manager" subtitle="Toggle built-in layers; upload exact India / Tamil Nadu boundaries" right={<Badge tone="violet"><Layers size={11} /> Vector</Badge>}>
          <div className="space-y-1.5">
            {layerDefs.map((l) => (
              <label key={l.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-violet-500/10 bg-obsidian-900/50 px-3 py-2.5 text-xs hover:border-violet-500/30">
                <input type="checkbox" checked={l.enabled} onChange={() => toggleLayer(l.id)} className="accent-violet-500" />
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />
                <span className="flex-1">
                  <span className="font-medium text-slate-200">{l.name}</span>
                  <span className="block text-[10px] text-slate-500">{l.description}</span>
                </span>
                <span className="font-mono text-[9px] uppercase text-slate-600">{l.kind}</span>
              </label>
            ))}
          </div>

          <div
            onClick={() => geoRef.current?.click()}
            className="mt-3 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-violet-500/25 bg-obsidian-900/40 px-4 py-5 hover:border-violet-500/50"
          >
            <MapIcon size={22} className="text-violet-300" />
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-200">Upload GeoJSON boundary slot</p>
              <p className="text-[10px] text-slate-500">
                {customGeoName ? `Active custom layer: ${customGeoName}` : 'Drop-ready: India states, TN districts, EEZ — drawn in amber on every map'}
              </p>
            </div>
            <Upload size={14} className="text-slate-500" />
            <input ref={geoRef} type="file" accept=".json,.geojson" hidden onChange={onGeoUpload} />
          </div>
          {geoError && <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">{geoError}</p>}
        </Panel>

        <Panel title="Curated India Imagery Cards" subtitle="Built-in synthetic composites — click to preview" right={<SimBadge label="Fallback tiles active" />}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CURATED.map((c, i) => (
              <button
                key={c.id}
                onClick={() => setPreview(c)}
                className="group overflow-hidden rounded-lg border border-violet-500/15 bg-obsidian-900/60 text-left transition-colors hover:border-violet-500/40"
              >
                <div className="relative aspect-[8/5] w-full">
                  <img src={syntheticPreview(i + 1, c.kind.toUpperCase())} alt={c.name} className="h-full w-full object-cover" />
                  <span className="absolute right-1.5 top-1.5 opacity-0 transition-opacity group-hover:opacity-100"><Eye size={13} className="text-violet-200" /></span>
                </div>
                <div className="p-2">
                  <p className="truncate text-[10px] font-semibold text-slate-200">{c.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-slate-500">{c.description}</p>
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Image Asset Manager" subtitle="Drop your own PNG/JPG cyclone & satellite photos — used in Damage Assessment and previews" right={<Badge tone="cyan"><ImageIcon size={11} /> Raster</Badge>}>
          <div
            onClick={() => imgRef.current?.click()}
            className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-violet-500/25 bg-obsidian-900/40 px-4 py-6 hover:border-violet-500/50"
          >
            <Satellite size={22} className="text-violet-300" />
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-200">Add PNG / JPG assets</p>
              <p className="text-[10px] text-slate-500">Multiple files supported · stored as compressed data URIs</p>
            </div>
            <Upload size={14} className="text-slate-500" />
            <input ref={imgRef} type="file" accept="image/png,image/jpeg" multiple hidden onChange={onImageUpload} />
          </div>

          {images.length === 0 ? (
            <div className="mt-3">
              <EmptyHint>No user images yet. Uploaded assets appear here and become selectable as BEFORE/AFTER frames in the Damage Assessment workspace.</EmptyHint>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {images.map((img) => (
                <div key={img.id} className="group relative overflow-hidden rounded-lg border border-violet-500/20">
                  <img src={img.src} alt={img.name} className="aspect-[4/3] w-full cursor-pointer object-cover" onClick={() => setPreview(img)} />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-obsidian-950/80 px-1.5 py-1">
                    <span className="truncate text-[9px] text-slate-300">{img.name}</span>
                    <button onClick={() => removeImage(img.id)} className="text-rose-300 hover:text-rose-200"><Trash2 size={11} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Modal Preview" subtitle={preview ? preview.name : 'Select any imagery card or asset'}>
          {preview ? (
            <div>
              <div className="overflow-hidden rounded-lg border border-violet-500/25">
                <img src={'src' in preview && preview.src ? (preview as { src: string }).src : syntheticPreview(preview.name.length, preview.kind.toUpperCase())} alt={preview.name} className="max-h-72 w-full object-contain" />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-200">{preview.name}</p>
                  {preview.description && <p className="text-[10px] text-slate-500">{preview.description}</p>}
                </div>
                <Badge tone={KIND_TONE[preview.kind]}>{preview.kind}</Badge>
              </div>
              <button onClick={() => setPreview(null)} className="mt-3 w-full rounded-lg border border-slate-600/40 py-1.5 text-[11px] text-slate-300 hover:text-slate-100">Close preview</button>
            </div>
          ) : (
            <EmptyHint>Click any curated card above or an uploaded asset to open the full preview slot.</EmptyHint>
          )}
        </Panel>

        <Panel title="Layer Notes">
          <ul className="space-y-1.5 text-[10px] leading-relaxed text-slate-400">
            <li>· Built-in coastline and basin polygons are simplified for instant demo use.</li>
            <li>· Uploaded GeoJSON replaces display styling, not the source of truth — boundaries stay local to your session and map views.</li>
            <li>· Curated cards render synthetic composites until real imagery files are added through the Image Asset Manager.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

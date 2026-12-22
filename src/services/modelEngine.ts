// modelEngine.ts — swappable inference layer.
// Implements the ModelPlugin interface. The active plugin defaults to the
// client-side "DemoWeightsPlugin" (simulated). A real FastAPI backend plugin
// can be registered via registerPlugin() and all workspaces switch instantly.
import type {
  FeatureImportance,
  Forecast,
  ModelVersion,
  SimParams,
  TrackPoint,
  TrainingMetrics,
} from '../modules/types';
import { SEED_CONE_KM, SEED_ENSEMBLE, SEED_TRACK } from '../modules/seedData';

export interface ModelPlugin {
  id: string;
  label: string;
  /** Where the model executes: in-browser demo weights or remote backend */
  runtime: 'demo' | 'remote';
  /** Full forecast for the active storm */
  predictForecast(): Promise<Forecast>;
  /** Recompute a track/intensity under what-if parameters */
  simulate(params: SimParams): Promise<{ track: TrackPoint[]; peakKt: number; landfallShiftKm: number }>;
  /** Explainability for the current forecast step */
  explain(): Promise<{ importance: FeatureImportance[]; narrative: string[] }>;
  /** Train on an uploaded dataset (BYO algorithm adapters live here) */
  train(payload: TrainPayload): Promise<{ metrics: TrainingMetrics; logs: string[]; version: ModelVersion }>;
}

export interface TrainPayload {
  datasetName: string;
  rows: number;
  columns: string[];
  columnMap: Record<string, string | null>;
  split: number; // validation fraction
  algorithm:
    | 'custom-hook'
    | 'gradient-boosting'
    | 'sequence-lstm'
    | 'webhook-fastapi';
  webhookUrl?: string;
  trainingCode?: string;
}

// ---------------------------------------------------------------------------
// Demo weights plugin (client-side simulation, deterministic)
// ---------------------------------------------------------------------------

const FEATURE_IMPORTANCE: FeatureImportance[] = [
  { feature: 'Sea-surface temperature (SST)', value: 0.28, direction: 'intensify' },
  { feature: 'Ocean heat content (OHC)', value: 0.22, direction: 'intensify' },
  { feature: 'Vertical wind shear (200-850)', value: -0.17, direction: 'weaken' },
  { feature: 'Mid-level humidity (500hPa)', value: 0.12, direction: 'intensify' },
  { feature: 'Eddy kinetic budget', value: 0.09, direction: 'intensify' },
  { feature: 'Vortex alignment', value: 0.06, direction: 'intensify' },
  { feature: 'Land interaction proximity', value: -0.04, direction: 'weaken' },
  { feature: 'Beta-drift steering', value: 0.02, direction: 'neutral' },
];

const NARRATIVES = [
  'Warning triggered: forecast intensity crossed the 100 kt Severe-Cyclonic-Storm threshold within the 24h window, driven primarily by anomalously warm SST (29.8 °C, +1.1 °C above climatology) and high ocean heat content along the track.',
  'Vertical wind shear is forecast to stay below 12 kt through landfall, removing the usual braking mechanism — the model assigns a 0.22 positive contribution to intensification.',
  'Uncertainty cone widens sharply after +36h where ensemble members diverge between a northward recurve and a WNW track into the Ongole–Bapatla sector.',
  'Landfall ETA confidence is high (±3h) because steering flow is locked to a deep subtropical ridge over central India.',
];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export class DemoWeightsPlugin implements ModelPlugin {
  id = 'demo-weights';
  label = 'Demo Weights (in-browser, simulated)';
  runtime = 'demo' as const;

  async predictForecast(): Promise<Forecast> {
    return {
      stormName: 'VEGHA (Simulated)',
      currentLat: SEED_TRACK.find((t) => t.timeHours === 0)!.lat,
      currentLon: SEED_TRACK.find((t) => t.timeHours === 0)!.lon,
      currentWindKt: SEED_TRACK.find((t) => t.timeHours === 0)!.windKt,
      currentPressureHpa: SEED_TRACK.find((t) => t.timeHours === 0)!.pressureHpa,
      movementDeg: 292,
      speedKt: 11,
      track: SEED_TRACK,
      coneKm: SEED_CONE_KM,
      ensemble: SEED_ENSEMBLE,
      landfallEtaHours: 44,
      landfallLocation: 'Near Kavali–Ongole coast, Andhra Pradesh',
      riProbability: 38,
      basin: 'Bay of Bengal',
    };
  }

  async simulate(params: SimParams): Promise<{ track: TrackPoint[]; peakKt: number; landfallShiftKm: number }> {
    // Intensity response: SST anomaly amplifies, shear damps (SHIPS-style scaling)
    const intensityFactor =
      1 + params.sstAnomaly * 0.16 - Math.max(0, params.windShear - 10) * 0.012 - (params.translationSpeed - 11) * 0.004;
    const peakKt = clamp(params.initialIntensityKt * intensityFactor * 1.35, 30, 165);
    // Landfall angle: directer (closer to 270°) crossings pile water onshore
    const angleRad = ((params.landfallAngle - 270) * Math.PI) / 180;
    const landfallShiftKm = Math.sin(angleRad) * 62 + params.translationSpeed * 2.2;

    const track: TrackPoint[] = SEED_TRACK.map((p) => {
      const progress = p.timeHours <= 0 ? 0 : Math.min(1, p.timeHours / 48);
      const latShift = (params.sstAnomaly * 0.6 - params.windShear * 0.04) * progress;
      return {
        timeHours: p.timeHours,
        lat: p.lat + latShift,
        lon: p.lon + (params.translationSpeed - 11) * 0.05 * progress - angleRad * 0.8 * progress,
        windKt: Math.round(30 + (p.windKt - 30) * (0.55 + intensityFactor * 0.45)),
        pressureHpa: Math.round(1010 - (1010 - p.pressureHpa) * clamp(intensityFactor, 0.6, 1.35)),
        category: p.category,
      };
    });
    return { track, peakKt: Math.round(peakKt), landfallShiftKm: Math.round(landfallShiftKm) };
  }

  async explain() {
    return { importance: FEATURE_IMPORTANCE, narrative: NARRATIVES };
  }

  async train(payload: TrainPayload): Promise<{ metrics: TrainingMetrics; logs: string[]; version: ModelVersion }> {
    const logs: string[] = [];
    const push = (s: string) => logs.push(s);
    push(`[init] dataset="${payload.datasetName}" rows=${payload.rows} cols=${payload.columns.length}`);
    push(`[map] role binding: ${Object.entries(payload.columnMap).filter(([, v]) => v).map(([k, v]) => `${k}→${v}`).join(', ') || 'auto'}`);
    push(`[split] train/val = ${Math.round((1 - payload.split) * 100)}/${Math.round(payload.split * 100)}`);

    if (payload.algorithm === 'webhook-fastapi' && payload.webhookUrl) {
      push(`[webhook] forwarding training request to ${payload.webhookUrl}`);
      try {
        const res = await fetch(payload.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        push('[webhook] remote training accepted');
        const metrics: TrainingMetrics = {
          rmse: Number(data.rmse) || 4.2,
          mae: Number(data.mae) || 3.1,
          riF1: Number(data.riF1) || 0.81,
          trackErrorKm: Number(data.trackErrorKm) || 78,
        };
        return { metrics, logs, version: this.makeVersion(payload, metrics) };
      } catch (e) {
        push(`[webhook] endpoint unreachable (${(e as Error).message}) — falling back to local preset fit`);
      }
    }

    const algoLabel: Record<string, string> = {
      'custom-hook': 'Custom Algorithm Hook',
      'gradient-boosting': 'Gradient Boosting Preset (XGBoost-style)',
      'sequence-lstm': 'Sequence/LSTM Preset (2×64, dropout 0.2)',
      'webhook-fastapi': 'FastAPI Endpoint',
    };
    push(`[fit] adapter=${algoLabel[payload.algorithm] ?? payload.algorithm}`);
    for (const line of this.pseudoTrain(payload.algorithm)) {
      push(line);
    }
    const base = payload.algorithm === 'sequence-lstm' ? { rmse: 3.6, mae: 2.7, riF1: 0.86, trackErrorKm: 66 } : payload.algorithm === 'gradient-boosting' ? { rmse: 4.4, mae: 3.2, riF1: 0.79, trackErrorKm: 84 } : { rmse: 5.1, mae: 3.9, riF1: 0.72, trackErrorKm: 101 };
    const jitter = (v: number, f: number) => Math.round(v * f * 100) / 100;
    const metrics: TrainingMetrics = {
      rmse: jitter(base.rmse, 0.9 + Math.random() * 0.2),
      mae: jitter(base.mae, 0.9 + Math.random() * 0.2),
      riF1: Math.round((base.riF1 + Math.random() * 0.06 - 0.03) * 100) / 100,
      trackErrorKm: Math.round(base.trackErrorKm * (0.9 + Math.random() * 0.2)),
    };
    push(`[eval] RMSE=${metrics.rmse} MAE=${metrics.mae} RI-F1=${metrics.riF1} TrackErr=${metrics.trackErrorKm}km`);
    push('[done] model artifact serialized to local registry');
    return { metrics, logs, version: this.makeVersion(payload, metrics) };
  }

  private *pseudoTrain(algorithm: string): Generator<string> {
    const steps = algorithm === 'sequence-lstm' ? 8 : 5;
    for (let i = 1; i <= steps; i++) {
      const loss = (0.62 * Math.exp(-i * 0.45) + 0.05).toFixed(4);
      yield `[epoch ${i}/${steps}] loss=${loss}`;
    }
  }

  private makeVersion(payload: TrainPayload, metrics: TrainingMetrics): ModelVersion {
    return {
      id: `mv-${Date.now()}`,
      name: `${payload.datasetName.replace(/\.[^.]+$/, '')} · ${new Date().toISOString().slice(0, 16)}`,
      algorithm: payload.algorithm,
      datasetName: payload.datasetName,
      rowsCount: payload.rows,
      features: payload.columns,
      metrics,
      config: { split: payload.split, columnMap: payload.columnMap },
      status: 'trained',
      createdAt: new Date().toISOString(),
    };
  }
}

// ---------------------------------------------------------------------------
// Remote FastAPI plugin — swap this in when your Python backend is live
// ---------------------------------------------------------------------------

export class FastApiPlugin implements ModelPlugin {
  id = 'fastapi-backend';
  label = 'FastAPI Backend (Uvicorn)';
  runtime = 'remote' as const;
  constructor(private baseUrl: string) {}

  async predictForecast(): Promise<Forecast> {
    const res = await fetch(`${this.baseUrl}/api/predict`);
    if (!res.ok) throw new Error(`predict failed: ${res.status}`);
    return res.json();
  }
  async simulate(params: SimParams) {
    const res = await fetch(`${this.baseUrl}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`simulate failed: ${res.status}`);
    return res.json();
  }
  async explain() {
    const res = await fetch(`${this.baseUrl}/api/explain`);
    if (!res.ok) throw new Error(`explain failed: ${res.status}`);
    return res.json();
  }
  async train(payload: TrainPayload) {
    const res = await fetch(`${this.baseUrl}/api/train`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`train failed: ${res.status}`);
    return res.json();
  }
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

let activePlugin: ModelPlugin = new DemoWeightsPlugin();

export function getActivePlugin(): ModelPlugin {
  return activePlugin;
}

export function registerPlugin(plugin: ModelPlugin): void {
  activePlugin = plugin;
}

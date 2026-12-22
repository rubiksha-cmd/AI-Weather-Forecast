import { useEffect, useState } from "react";
import {
  fetchBaselineMetrics,
  predictWindSpeed,
  type BaselineMetrics,
  type WeatherRecord,
} from "../lib/windApi";

export function WindPredictorCard() {
  const [metrics, setMetrics] = useState<BaselineMetrics | null>(null);
  const [prediction, setPrediction] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<WeatherRecord>({
    time_index: 0,
    level_index: 0,
    latitude: 13.08,
    longitude: 80.27,
    t: 301.5,
    z: 120.0,
  });

  useEffect(() => {
    fetchBaselineMetrics()
      .then(setMetrics)
      .catch((err: Error) => setError(err.message));
  }, []);

  async function handlePredict() {
    setLoading(true);
    setError(null);
    try {
      const res = await predictWindSpeed([form]);
      setPrediction(res.predictions[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prediction failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-900 p-5 text-slate-100 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Korak Space Wind Predictor</h2>
        {metrics && (
          <span className="rounded bg-purple-950 px-2.5 py-1 text-xs text-orange-300">
            MAE {metrics.mae} · R² {metrics.r2}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        {(Object.keys(form) as (keyof WeatherRecord)[]).map((key) => (
          <label key={key} className="flex flex-col gap-1">
            <span className="text-slate-400">{key}</span>
            <input
              type="number"
              step="any"
              value={form[key]}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  [key]: Number(e.target.value),
                }))
              }
              className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5"
            />
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={handlePredict}
        disabled={loading}
        className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-orange-400 disabled:opacity-50"
      >
        {loading ? "Predicting..." : "Predict Wind Speed"}
      </button>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      {prediction !== null && !error && (
        <p className="text-sm text-emerald-300">
          Predicted wind speed: <strong>{prediction}</strong>
        </p>
      )}
    </div>
  );
}

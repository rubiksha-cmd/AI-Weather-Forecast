export interface WeatherRecord {
  time_index: number;
  level_index: number;
  latitude: number;
  longitude: number;
  t: number;
  z: number;
}

export interface PredictResponse {
  count: number;
  features_used: string[];
  predictions: number[];
}

export interface BaselineMetrics {
  model: string;
  dataset_slice: string;
  rows_evaluated: number;
  mae: number;
  r2: number;
}

const API_BASE =
  (import.meta.env.VITE_WIND_API_URL as string | undefined) ??
  "http://127.0.0.1:8000";

export async function fetchBaselineMetrics(): Promise<BaselineMetrics> {
  const res = await fetch(`${API_BASE}/metrics`);
  if (!res.ok) throw new Error(`Metrics request failed: ${res.status}`);
  return res.json();
}

export async function predictWindSpeed(
  records: WeatherRecord[]
): Promise<PredictResponse> {
  const res = await fetch(`${API_BASE}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ records }),
  });
  if (!res.ok) throw new Error(`Prediction request failed: ${res.status}`);
  return res.json();
}

// Korak Space — shared domain types

export interface TrackPoint {
  timeHours: number; // hours from now
  lat: number;
  lon: number;
  windKt: number;
  pressureHpa: number;
  category: string;
}

export interface EnsembleMember {
  id: number;
  points: { lat: number; lon: number; timeHours: number }[];
}

export interface Forecast {
  stormName: string;
  currentLat: number;
  currentLon: number;
  currentWindKt: number;
  currentPressureHpa: number;
  movementDeg: number;
  speedKt: number;
  track: TrackPoint[];
  coneKm: number[]; // radius of uncertainty per forecast hour
  ensemble: EnsembleMember[];
  landfallEtaHours: number | null;
  landfallLocation: string;
  riProbability: number;
  basin: 'Bay of Bengal' | 'Arabian Sea';
}

export interface FeatureImportance {
  feature: string;
  value: number; // contribution
  direction: 'intensify' | 'weaken' | 'neutral';
}

export interface AlertLocation {
  id: string;
  name: string;
  state: string;
  lat: number;
  lon: number;
  coastal: boolean;
  geofenceKm: number;
  population: number;
}

export interface Advisory {
  id: string;
  sector: 'shipping' | 'aviation' | 'shelters' | 'fishermen';
  title: string;
  zone: string;
  severity: 'advisory' | 'watch' | 'warning';
  message: string;
  seaState: string;
  beaufort: number;
  issuedAgoHours: number;
}

export interface DispatchRecord {
  id: string;
  channel: 'SMS' | 'CAP' | 'VHF' | 'PUSH' | 'IVR';
  sector: string;
  zone: string;
  message: string;
  severity: string;
  status: 'queued' | 'sent' | 'delivered' | 'acked' | 'failed';
  recipients: number;
  createdAt: string;
  deliveredAt?: string;
  ackedAt?: string;
  retries: number;
}

export interface DamageWard {
  id: string;
  district: string;
  ward: string;
  population: number;
  buildingsDamaged: number;
  buildingsPercent: number;
  vegetationLoss: number;
  powerOutages: number;
  waterlogging: 'none' | 'minor' | 'moderate' | 'severe';
  ndviDelta: number;
  lat: number;
  lon: number;
}

export interface TrainingMetrics {
  rmse: number;
  mae: number;
  riF1: number;
  trackErrorKm: number;
}

export interface ModelVersion {
  id: string;
  name: string;
  algorithm: string;
  datasetName: string;
  rowsCount: number;
  features: string[];
  metrics: TrainingMetrics;
  config: Record<string, unknown>;
  status: 'trained' | 'training' | 'failed';
  createdAt: string;
}

export interface DatasetColumnStats {
  column: string;
  mappedRole: string | null;
  missing: number;
  dtype: 'numeric' | 'text' | 'time';
  sample: string[];
}

export interface SimParams {
  sstAnomaly: number; // °C
  windShear: number; // kt
  translationSpeed: number; // kt
  landfallAngle: number; // degrees
  initialIntensityKt: number;
}

export interface GeoLayerDef {
  id: string;
  name: string;
  description: string;
  kind: 'coastline' | 'sea' | 'eez' | 'states' | 'districts' | 'custom';
  enabled: boolean;
  color: string;
}

export interface ImageAsset {
  id: string;
  name: string;
  kind: 'satellite' | 'radar' | 'optical' | 'coastal';
  url?: string;
  uploadedAt?: string;
  synthetic?: boolean;
}

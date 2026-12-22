// Feature Registry — the single place to add or reorder workspaces.
// Add a new module here and the left rail, top command bar, and router pick it up.

import type { ComponentType } from 'react';
import PathPrediction from './workspaces/PathPrediction';
import RapidIntensification from './workspaces/RapidIntensification';
import LocationAlerts from './workspaces/LocationAlerts';
import SectorWarnings from './workspaces/SectorWarnings';
import ExplainableAI from './workspaces/ExplainableAI';
import WhatIfSimulation from './workspaces/WhatIfSimulation';
import DangerZoneMapping from './workspaces/DangerZoneMapping';
import VoiceAlerts from './workspaces/VoiceAlerts';
import DeliveryTracking from './workspaces/DeliveryTracking';
import DamageAssessment from './workspaces/DamageAssessment';
import DatasetStudio from './workspaces/DatasetStudio';
import GeoMediaManager from './workspaces/GeoMediaManager';

export interface FeatureModule {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  icon: string; // lucide icon name key resolved in the rail
  group: 'operations' | 'intelligence' | 'studio';
  component: ComponentType;
  requiresBackend?: boolean;
}

export const FEATURE_REGISTRY: FeatureModule[] = [
  { id: 'path', title: 'Cyclone Path Prediction', shortTitle: 'Path Prediction', description: 'Forecast cone, uncertainty envelope, landfall ETA scrubber, ensemble spread', icon: 'route', group: 'operations', component: PathPrediction },
  { id: 'ri', title: 'Rapid Intensification Detection', shortTitle: 'Rapid Intensification', description: 'Pressure-drop & wind-acceleration monitor with RI probability gauge', icon: 'gauge', group: 'intelligence', component: RapidIntensification },
  { id: 'alerts', title: 'Location-Based Alerts', shortTitle: 'Location Alerts', description: 'Pin / district coastal-coordinate lookup with geofence & lead-time countdowns', icon: 'map-pin', group: 'operations', component: LocationAlerts },
  { id: 'sectors', title: 'Sector-Specific Warning System', shortTitle: 'Sector Warnings', description: 'Shipping, aviation, shelters & fishermen advisories with Beaufort guidance', icon: 'anchor', group: 'operations', component: SectorWarnings },
  { id: 'xai', title: 'Explainable AI', shortTitle: 'Explainable AI', description: 'Feature importance, SHAP-style waterfall, why-this-warning cards', icon: 'brain', group: 'intelligence', component: ExplainableAI },
  { id: 'whatif', title: 'What-If Cyclone Simulation', shortTitle: 'What-If Simulation', description: 'SST, shear, translation & angle sliders with live track recalculation', icon: 'sliders-horizontal', group: 'intelligence', component: WhatIfSimulation },
  { id: 'danger', title: 'Dynamic Danger-Zone Mapping', shortTitle: 'Danger Zones', description: 'Surge inundation, wind swath, evacuation corridors synced to timeline', icon: 'triangle-alert', group: 'operations', component: DangerZoneMapping },
  { id: 'voice', title: 'Multilingual Voice Alerts', shortTitle: 'Voice Alerts', description: '8-language advisory generator with Web Speech playback & export', icon: 'volume-2', group: 'operations', component: VoiceAlerts },
  { id: 'delivery', title: 'Alert Delivery Tracking', shortTitle: 'Delivery Tracking', description: 'Dispatch log & funnel metrics across SMS, CAP, VHF and Push channels', icon: 'send', group: 'operations', component: DeliveryTracking },
  { id: 'damage', title: 'Post-Cyclone Damage Assessment', shortTitle: 'Damage Assessment', description: 'Before/after imagery slider, ward impact table, exportable reports', icon: 'clipboard-check', group: 'intelligence', component: DamageAssessment },
  { id: 'dataset', title: 'Dataset Studio & BYO Trainer', shortTitle: 'Dataset Studio', description: 'CSV/Excel ingest, column auto-mapping, algorithm adapters, live metrics', icon: 'database', group: 'studio', component: DatasetStudio },
  { id: 'geomedia', title: 'Geo Media & Map Layer Manager', shortTitle: 'Geo Media', description: 'India GeoJSON layer manager + satellite/radar imagery asset slots', icon: 'layers', group: 'studio', component: GeoMediaManager },
];

export const GROUP_LABELS: Record<FeatureModule['group'], string> = {
  operations: 'Operations',
  intelligence: 'Intelligence',
  studio: 'Model & Data Studio',
};

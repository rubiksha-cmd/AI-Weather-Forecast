// Realistic North Indian Ocean seed data — simulated storm "Vegha" (ANN bolide class)
import type {
  Advisory,
  AlertLocation,
  DamageWard,
  DispatchRecord,
  EnsembleMember,
  Forecast,
  TrackPoint,
} from './types';

const cat = (kt: number): string => {
  if (kt >= 137) return 'Extremely Severe Cyclonic Storm';
  if (kt >= 104) return 'Very Severe Cyclonic Storm';
  if (kt >= 64) return 'Severe Cyclonic Storm';
  if (kt >= 34) return 'Cyclonic Storm';
  if (kt >= 28) return 'Deep Depression';
  return 'Depression';
};

const RAW_TRACK: [number, number, number, number, number][] = [
  // [hours, lat, lon, windKt, pressureHpa]
  [-72, 10.2, 89.4, 45, 986],
  [-48, 11.4, 88.1, 55, 982],
  [-24, 12.6, 86.7, 65, 976],
  [0, 13.5, 85.3, 85, 968],
  [6, 13.9, 84.6, 92, 963],
  [12, 14.3, 83.8, 100, 957],
  [18, 14.8, 82.9, 108, 950],
  [24, 15.3, 81.9, 115, 944],
  [36, 16.1, 80.6, 120, 940],
  [48, 16.8, 79.4, 110, 948],
  [60, 17.4, 78.2, 85, 962],
  [72, 17.9, 77.1, 55, 984],
];

export const SEED_TRACK: TrackPoint[] = RAW_TRACK.map(([t, lat, lon, kt, p]) => ({
  timeHours: t,
  lat,
  lon,
  windKt: kt,
  pressureHpa: p,
  category: cat(kt),
}));

export const SEED_ENSEMBLE: EnsembleMember[] = Array.from({ length: 12 }, (_, i) => {
  const spread = ((i % 4) + 1) * 0.28;
  const drift = (i - 5.5) * 0.09;
  return {
    id: i + 1,
    points: SEED_TRACK.filter((p) => p.timeHours >= 0).map((p) => ({
      timeHours: p.timeHours,
      lat: p.lat + drift + Math.sin(i * 1.7 + p.timeHours / 12) * spread * 0.4,
      lon: p.lon + drift * 0.6 - spread * (p.timeHours / 72),
    })),
  };
});

// Cone radius (km) at 0/6/12/24/48/72h — approximate 70th-percentile error envelope
export const SEED_CONE_KM = [0, 40, 65, 110, 190, 290];

export const SEED_FORECAST: Forecast = {
  stormName: 'VEGHA (Simulated)',
  currentLat: 13.5,
  currentLon: 85.3,
  currentWindKt: 85,
  currentPressureHpa: 968,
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

export const SEED_LOCATIONS: AlertLocation[] = [
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.08, lon: 80.27, coastal: true, geofenceKm: 60, population: 7088000 },
  { id: 'vizag', name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.69, lon: 83.22, coastal: true, geofenceKm: 55, population: 2031000 },
  { id: 'ongole', name: 'Ongole', state: 'Andhra Pradesh', lat: 15.51, lon: 80.05, coastal: true, geofenceKm: 45, population: 385000 },
  { id: 'paradip', name: 'Paradip', state: 'Odisha', lat: 20.32, lon: 86.61, coastal: true, geofenceKm: 50, population: 78000 },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.93, lon: 76.27, coastal: true, geofenceKm: 45, population: 2117000 },
  { id: 'bhuj', name: 'Bhuj', state: 'Gujarat', lat: 23.25, lon: 69.67, coastal: false, geofenceKm: 40, population: 214000 },
  { id: 'portblair', name: 'Port Blair', state: 'Andaman & Nicobar', lat: 11.62, lon: 92.73, coastal: true, geofenceKm: 70, population: 142000 },
  { id: 'machilipatnam', name: 'Machilipatnam', state: 'Andhra Pradesh', lat: 16.19, lon: 81.14, coastal: true, geofenceKm: 40, population: 183000 },
];

export const SEED_ADVISORIES: Advisory[] = [
  { id: 'a1', sector: 'shipping', title: 'Port operations suspended', zone: 'Kakinada–Visakhapatnam', severity: 'warning', message: 'Signal No. 9 hoisted. All loading/unloading suspended; vessels to relocate seaward beyond 60 nm by 06:00 IST.', seaState: 'Very rough (5.5–6.5 m)', beaufort: 9, issuedAgoHours: 2 },
  { id: 'a2', sector: 'shipping', title: 'Anchorage advisory', zone: 'Chennai–Cuddalore roadstead', severity: 'watch', message: 'Anchored vessels maintain 2 nm separation and 24h engine readiness.', seaState: 'Rough (3.0–4.5 m)', beaufort: 7, issuedAgoHours: 4 },
  { id: 'a3', sector: 'aviation', title: 'ATC flow restrictions', zone: 'VOCB / VOCI / VOHS terminal areas', severity: 'watch', message: 'Expect 40–70 min ground delays after 12:00 IST; diversion fuel mandatory for arrivals.', seaState: 'n/a', beaufort: 6, issuedAgoHours: 3 },
  { id: 'a4', sector: 'aviation', title: 'Hangar & apron securing', zone: 'Visakhapatnam VOHS', severity: 'warning', message: 'Tie down all light aircraft; secure ground support equipment by 18:00 IST.', seaState: 'n/a', beaufort: 8, issuedAgoHours: 1 },
  { id: 'a5', sector: 'shelters', title: 'Shelter activation phase II', zone: 'Bapatla–Ongole belt', severity: 'warning', message: '186 shelters opening at 17:00 IST with 92,000 capacity; dry rations for 72h pre-staged.', seaState: 'n/a', beaufort: 7, issuedAgoHours: 5 },
  { id: 'a6', sector: 'shelters', title: 'Civil defense recall', zone: 'Machilipatnam taluk', severity: 'advisory', message: 'Ward officers to verify siren coverage and route signage on evacuation corridors 4A–4C.', seaState: 'n/a', beaufort: 5, issuedAgoHours: 8 },
  { id: 'a7', sector: 'fishermen', title: 'Return to shore', zone: 'Bay of Bengal NW', severity: 'warning', message: 'All fishing craft not to venture out; those at sea return immediately before 06:00 IST tomorrow.', seaState: 'Very rough (5.0–6.0 m)', beaufort: 9, issuedAgoHours: 2 },
  { id: 'a8', sector: 'fishermen', title: 'Harbour safety', zone: 'Karaikal / Nagapattinam', severity: 'watch', message: 'Double moorings, remove fuel from boats, secure fish-drying racks.', seaState: 'Moderate (2.0–2.5 m)', beaufort: 6, issuedAgoHours: 6 },
];

export const SEED_DISPATCH: DispatchRecord[] = [
  { id: 'd1', channel: 'SMS', sector: 'Fishermen', zone: 'Nizampatnam', message: 'Immediate return to shore — VEGHA warning', severity: 'warning', status: 'delivered', recipients: 18420, createdAt: 'T-1.5h', deliveredAt: 'T-1.4h', ackedAt: 'T-0.9h', retries: 0 },
  { id: 'd2', channel: 'CAP', sector: 'All sectors', zone: 'AP coastal districts', message: 'Cyclone alert VEGHA Orange', severity: 'warning', status: 'acked', recipients: 402000, createdAt: 'T-2.0h', deliveredAt: 'T-1.9h', ackedAt: 'T-1.2h', retries: 0 },
  { id: 'd3', channel: 'VHF', sector: 'Shipping', zone: 'Kakinada anchorage', message: 'Signal 9 — relocate seaward', severity: 'warning', status: 'sent', recipients: 96, createdAt: 'T-1.0h', retries: 1 },
  { id: 'd4', channel: 'PUSH', sector: 'Civil Defense', zone: 'Ongole wards 1-28', message: 'Shelter phase II activation notice', severity: 'warning', status: 'delivered', recipients: 3315, createdAt: 'T-0.8h', deliveredAt: 'T-0.7h', retries: 0 },
  { id: 'd5', channel: 'SMS', sector: 'Aviation', zone: 'VOCB ops', message: 'Flow restriction advisory 12Z-18Z', severity: 'advisory', status: 'queued', recipients: 240, createdAt: 'T-0.2h', retries: 0 },
  { id: 'd6', channel: 'IVR', sector: 'Shelters', zone: 'Bapatla belt', message: 'Ward officer roll call request', severity: 'advisory', status: 'failed', recipients: 112, createdAt: 'T-3.1h', retries: 2 },
  { id: 'd7', channel: 'SMS', sector: 'Fishermen', zone: 'Karaikal', message: 'Harbour safety advisory', severity: 'advisory', status: 'delivered', recipients: 9210, createdAt: 'T-6.0h', deliveredAt: 'T-5.9h', ackedAt: 'T-5.2h', retries: 0 },
];

export const SEED_DAMAGE: DamageWard[] = [
  { id: 'w1', district: 'Bapatla', ward: 'Chirala W-12', population: 21400, buildingsDamaged: 1480, buildingsPercent: 34, vegetationLoss: 52, powerOutages: 18700, waterlogging: 'severe', ndviDelta: -0.19, lat: 15.87, lon: 80.35 },
  { id: 'w2', district: 'Bapatla', ward: 'Baptla W-4', population: 15800, buildingsDamaged: 920, buildingsPercent: 27, vegetationLoss: 40, powerOutages: 11200, waterlogging: 'severe', ndviDelta: -0.15, lat: 15.9, lon: 80.47 },
  { id: 'w3', district: 'Ongole', ward: 'Ongole W-7', population: 24900, buildingsDamaged: 1105, buildingsPercent: 19, vegetationLoss: 28, powerOutages: 14900, waterlogging: 'moderate', ndviDelta: -0.11, lat: 15.51, lon: 80.05 },
  { id: 'w4', district: 'Ongole', ward: 'Kandukur W-2', population: 12700, buildingsDamaged: 490, buildingsPercent: 15, vegetationLoss: 22, powerOutages: 6400, waterlogging: 'minor', ndviDelta: -0.08, lat: 15.22, lon: 79.9 },
  { id: 'w5', district: 'Nellore', ward: 'Kavali W-9', population: 18600, buildingsDamaged: 615, buildingsPercent: 12, vegetationLoss: 18, powerOutages: 5800, waterlogging: 'moderate', ndviDelta: -0.07, lat: 14.91, lon: 79.87 },
  { id: 'w6', district: 'Nellore', ward: 'Nellore W-15', population: 31500, buildingsDamaged: 830, buildingsPercent: 9, vegetationLoss: 14, powerOutages: 9100, waterlogging: 'minor', ndviDelta: -0.05, lat: 14.44, lon: 79.99 },
];

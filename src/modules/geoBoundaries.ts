// Simplified India boundary + Bay of Bengal / Arabian Sea polygons for map overlay.
// These are illustrative low-res polygons; exact boundaries can be uploaded
// via the Geo Media & Map Layer manager (GeoJSON upload slot).

export const INDIA_COASTLINE: [number, number][] = [
  [7.0, 77.3], [8.1, 77.5], [9.3, 78.1], [10.3, 79.8], [11.9, 80.2], [12.9, 80.2],
  [13.6, 80.2], [14.4, 80.1], [15.4, 80.3], [15.9, 80.9], [16.3, 81.2], [17.2, 82.2],
  [17.7, 83.2], [18.8, 84.5], [19.8, 85.6], [20.4, 86.4], [20.7, 86.9], [21.6, 87.4],
  [22.1, 88.1], [21.7, 88.9], [22.5, 89.1], [22.9, 90.0], [21.9, 91.0], [21.4, 91.8],
  [22.3, 92.0], [23.7, 91.2], [24.9, 91.5], [25.2, 92.0], [24.6, 92.6], [25.7, 93.3],
  [26.9, 93.7], [27.7, 95.3], [28.3, 96.5], [27.9, 97.4], [26.6, 96.5], [25.2, 95.1],
  [24.1, 93.4], [23.7, 92.0], [22.2, 90.5], [21.0, 89.1], [20.6, 88.6], [19.4, 87.2],
  [18.3, 85.8], [17.0, 84.0], [16.3, 82.3], [15.6, 81.2], [14.8, 80.2], [13.9, 80.3],
  [12.5, 80.1], [11.4, 79.9], [10.3, 79.9], [9.5, 78.9], [8.9, 78.3], [8.1, 77.6],
  [7.6, 77.0], [7.9, 76.4], [8.7, 74.9], [9.6, 74.0], [10.7, 73.0], [11.9, 72.6],
  [13.4, 72.9], [14.8, 73.1], [15.9, 73.2], [16.6, 72.6], [17.9, 72.8], [19.2, 72.6],
  [20.7, 70.9], [21.8, 70.0], [22.5, 69.0], [23.0, 68.2], [23.8, 68.1], [24.3, 68.3],
  [24.9, 68.2], [25.7, 67.4], [26.5, 66.7], [27.7, 66.9], [28.6, 67.7], [29.4, 69.4],
  [29.9, 71.0], [29.0, 72.0], [28.1, 73.4], [27.2, 74.9], [26.6, 76.1], [26.0, 77.3],
  [25.5, 78.6], [25.1, 80.0], [25.6, 81.4], [26.3, 82.9], [26.9, 84.0], [26.4, 85.0],
  [25.7, 86.0], [25.4, 87.2], [25.0, 88.2], [24.6, 89.2], [23.9, 89.6], [23.2, 88.9],
  [22.4, 88.2], [21.8, 87.5], [21.0, 86.9], [20.1, 86.3], [19.1, 85.2], [18.3, 84.1],
  [17.5, 83.0], [16.9, 82.2], [16.1, 81.0], [15.2, 80.1], [14.2, 79.9], [13.1, 79.9],
  [12.1, 79.9], [11.0, 79.7], [9.9, 79.3], [9.0, 78.4], [8.2, 77.7], [7.0, 77.3],
];

export const INDIA_MAINLAND_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    {
      type: 'Feature' as const,
      properties: { name: 'India (mainland, simplified)' },
      geometry: {
        type: 'Polygon' as const,
        coordinates: [
          [...INDIA_COASTLINE, [7.0, 77.3]].map(([lat, lon]) => [lon, lat]),
        ],
      },
    },
  ],
};

// Bay of Bengal approximate overlay polygon
export const BAY_OF_BENGAL: [number, number][] = [
  [5.0, 80.5], [5.0, 95.0], [12.0, 98.5], [17.0, 96.0], [21.5, 92.5], [22.0, 89.0],
  [20.5, 87.0], [18.5, 85.5], [16.0, 82.5], [13.5, 81.0], [10.0, 80.5], [5.0, 80.5],
];

export const ARABIAN_SEA: [number, number][] = [
  [5.0, 62.0], [5.0, 74.5], [8.5, 76.5], [12.0, 75.5], [16.0, 73.5], [20.5, 71.5],
  [23.0, 69.0], [24.5, 66.0], [25.0, 62.0], [5.0, 62.0],
];

export const INDIA_EEZ: [number, number][] = [
  [5.0, 76.0], [5.0, 81.0], [9.0, 82.5], [13.5, 83.0], [17.0, 84.5], [20.5, 88.5],
  [22.0, 89.5], [20.0, 90.5], [16.0, 89.0], [12.0, 84.0], [8.0, 79.0], [6.0, 76.5],
  [5.0, 76.0],
];

export const INDIAN_SEAS_GEOJSON = {
  type: 'FeatureCollection' as const,
  features: [
    { type: 'Feature' as const, properties: { name: 'Bay of Bengal' }, geometry: { type: 'Polygon' as const, coordinates: [BAY_OF_BENGAL.map(([lat, lon]) => [lon, lat])] } },
    { type: 'Feature' as const, properties: { name: 'Arabian Sea' }, geometry: { type: 'Polygon' as const, coordinates: [ARABIAN_SEA.map(([lat, lon]) => [lon, lat])] } },
    { type: 'Feature' as const, properties: { name: 'India EEZ (approx)' }, geometry: { type: 'Polygon' as const, coordinates: [INDIA_EEZ.map(([lat, lon]) => [lon, lat])] } },
  ],
};

// AppStore — shared client state: active workspace, map layers, custom geo,
// image assets, dispatch records. Persisted to Supabase where it matters.
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { DispatchRecord, GeoLayerDef, ImageAsset } from './types';
import { supabase } from '../services/supabaseClient';
import { SEED_DISPATCH } from './seedData';
import type { GeoLayerState } from '../components/IndiaCycloneMap';

export interface UploadedImage extends ImageAsset {
  src: string; // data URL or synthetic kind
}

interface AppStoreShape {
  workspace: string;
  setWorkspace: (id: string) => void;
  geoLayers: GeoLayerState;
  setGeoLayers: (s: GeoLayerState) => void;
  layerDefs: GeoLayerDef[];
  toggleLayer: (id: string) => void;
  customGeoName: string | null;
  setCustomGeo: (name: string, fc: GeoJSON.FeatureCollection) => void;
  images: UploadedImage[];
  addImage: (img: UploadedImage) => void;
  removeImage: (id: string) => void;
  dispatch: DispatchRecord[];
  addDispatch: (rec: DispatchRecord) => void;
  updateDispatch: (id: string, patch: Partial<DispatchRecord>) => void;
  simulateDispatch: () => void;
}

const AppStoreContext = createContext<AppStoreShape | null>(null);

const DEFAULT_LAYERS: GeoLayerDef[] = [
  { id: 'coastline', name: 'India Coastline', description: 'Mainland boundary (simplified)', kind: 'coastline', enabled: true, color: '#8B5CF6' },
  { id: 'seas', name: 'Bay of Bengal & Arabian Sea', description: 'Basin polygons with labels', kind: 'sea', enabled: true, color: '#22D3EE' },
  { id: 'eez', name: 'India EEZ', description: 'Exclusive Economic Zone (approx)', kind: 'eez', enabled: false, color: '#34D399' },
  { id: 'states', name: 'State Boundaries', description: 'Upload exact state/district GeoJSON', kind: 'states', enabled: false, color: '#A78BFA' },
  { id: 'districts', name: 'District Boundaries (TN focus)', description: 'Upload Tamil Nadu district polygons', kind: 'districts', enabled: false, color: '#C4B5FD' },
];

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [workspace, setWorkspace] = useState('path');
  const [layerDefs, setLayerDefs] = useState<GeoLayerDef[]>(DEFAULT_LAYERS);
  const [customGeoName, setCustomGeoName] = useState<string | null>(null);
  const [customGeoData, setCustomGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [dispatch, setDispatch] = useState<DispatchRecord[]>(SEED_DISPATCH);

  const geoLayers: GeoLayerState = useMemo(
    () => ({
      coastline: layerDefs.find((l) => l.id === 'coastline')?.enabled ?? true,
      seas: layerDefs.find((l) => l.id === 'seas')?.enabled ?? true,
      eez: layerDefs.find((l) => l.id === 'eez')?.enabled ?? false,
      custom: customGeoData,
    }),
    [layerDefs, customGeoData]
  );

  const toggleLayer = (id: string) =>
    setLayerDefs((prev) => prev.map((l) => (l.id === id ? { ...l, enabled: !l.enabled } : l)));

  const setCustomGeo = (name: string, fc: GeoJSON.FeatureCollection) => {
    setCustomGeoName(name);
    setCustomGeoData(fc);
    setLayerDefs((prev) => prev.map((l) => (l.id === 'states' ? { ...l, enabled: true } : l)));
  };

  const addImage = (img: UploadedImage) => setImages((prev) => [img, ...prev]);
  const removeImage = (id: string) => setImages((prev) => prev.filter((i) => i.id !== id));

  // Hydrate dispatch log from Supabase; fall back to seed on error.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supabase) return; // no connection configured — keep seed data
      const { data, error } = await supabase.from('dispatch_log').select('*').order('created_at', { ascending: false }).limit(50);
      if (!cancelled && !error && data && data.length > 0) {
        setDispatch(
          data.map((r: Record<string, unknown>) => ({
            id: r.id as string,
            channel: (r.channel as DispatchRecord['channel']),
            sector: r.sector as string,
            zone: r.zone as string,
            message: r.message as string,
            severity: r.severity as string,
            status: r.status as DispatchRecord['status'],
            recipients: r.recipients as number,
            createdAt: relativeFrom(r.created_at as string),
            deliveredAt: r.delivered_at ? relativeFrom(r.delivered_at as string) : undefined,
            ackedAt: r.acked_at ? relativeFrom(r.acked_at as string) : undefined,
            retries: r.retries as number,
          }))
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const addDispatch = (rec: DispatchRecord) => {
    setDispatch((prev) => [rec, ...prev]);
    (async () => {
      if (!supabase) return; // no connection configured — keep local only
      const { error } = await supabase.from('dispatch_log').insert({
        channel: rec.channel.toLowerCase(),
        sector: rec.sector,
        zone: rec.zone,
        message: rec.message,
        severity: rec.severity,
        status: rec.status,
        recipients: rec.recipients,
        retries: rec.retries,
      });
      if (error) console.warn('dispatch_log insert failed, kept locally', error.message);
    })();
  };

  const updateDispatch = (id: string, patch: Partial<DispatchRecord>) =>
    setDispatch((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  // Advance queued → sent → delivered/failed probabilistically
  const simulateDispatch = () =>
    setDispatch((prev) =>
      prev.map((d) => {
        if (d.status === 'queued') return { ...d, status: 'sent' as const };
        if (d.status === 'sent') return { ...d, status: Math.random() > 0.12 ? ('delivered' as const) : ('failed' as const), deliveredAt: 'just now' };
        if (d.status === 'delivered' && Math.random() > 0.5) return { ...d, status: 'acked' as const, ackedAt: 'just now' };
        if (d.status === 'failed' && d.retries < 3 && Math.random() > 0.5) return { ...d, status: 'sent' as const, retries: d.retries + 1 };
        return d;
      })
    );

  const value: AppStoreShape = {
    workspace, setWorkspace,
    geoLayers, setGeoLayers: () => {}, // managed via toggleLayer
    layerDefs, toggleLayer,
    customGeoName, setCustomGeo,
    images, addImage, removeImage,
    dispatch, addDispatch, updateDispatch, simulateDispatch,
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

function relativeFrom(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h >= 1) return `T-${h}h`;
  const m = Math.max(1, Math.floor(diff / 60_000));
  return `T-${m}m`;
}

export function useAppStore(): AppStoreShape {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore must be used within AppStoreProvider');
  return ctx;
}

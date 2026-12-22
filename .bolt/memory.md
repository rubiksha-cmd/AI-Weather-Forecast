# Project memory

## Product intent & audience

- Cyclone Intelligence And Early Warning Command: commercial-grade React/TypeScript app for North Indian Ocean cyclone tracking, rapid intensification detection, and multi-sector early warning intelligence.
- Core surfaces: interactive map, 12 modules in a left rail — path prediction (landfall scrubber), rapid-intensification gauge, location alerts, sector advisories, explainable AI, what-if simulation sliders, danger-zone mapping, 8-language voice alerts, delivery tracking, damage assessment (before/after slider), Dataset Studio, Geo Media manager.
- Runs on simulated North Indian Ocean storm data ("Vegha") with "Simulated · Awaiting Backend Model" badges; designed to accept user backend models (e.g., FastAPI webhook) and real boundaries/imagery.

## Brand personality & voice

- Operational command-center tone: precise, mission-critical, professional.
- Transparency emphasis: explainable AI, explicit provenance badges (simulated vs. live) on outputs.

## Visual design & UX direction

- Left-rail navigation with 12 module workspaces; studio pages (Dataset Studio, Geo Media manager) sit alongside operational modules.
- Dataset Studio patterns: drag-and-drop CSV/Excel ingest, column auto-mapping, train/validation split control, algorithm adapters, live training console with metrics (RMSE, MAE, RI-F1, track error), saved model versions.
- Geo Media patterns: toggleable map layers (India coastline, Bay of Bengal/Arabian Sea, EEZ), GeoJSON upload for custom boundaries, imagery preview modals, user image asset manager.
- Interactions: landfall scrubber, what-if sliders, before/after damage slider, live training console.
- Stack conventions: Vite + React + TS, Tailwind, lucide-react icons, `@/` path alias (per `.bolt/prompt`), recharts for charts.

## Decisions, constraints & rationale

- Keep dependency surface minimal (Tailwind + lucide-react only unless required) per `.bolt/prompt`.
- **Supabase client is now lazy/optional at startup.** Eager client construction crashed the app (blank page) when env vars weren't yet injected. AppStore and Dataset Studio handle a nullable client; persistence is simply disabled and the app runs on built-in sample data when the connection is unavailable. Never reintroduce eager Supabase initialization.
- Model engine loads seed storm data from a specific sample-data folder — path was fixed after a broken import caused the Vite overlay; verify data paths when relocating files.
- All module workspace files must exist and typecheck for the app to build (missing files previously broke load).
- Recharts formatter typings, refs, and forecast-spread props require careful TS handling — follow existing patterns in those files.
- Backend model connection pending; UI must clearly flag simulated data rather than implying live feeds.

## Open questions & assumptions

- Assumed: Supabase is the persistence layer (now optional at runtime); confirm auth requirements if alerts/delivery tracking go multi-user. Credentials live in env, never in code.
- Unresolved: details of the user's FastAPI model webhook (contract, endpoints, auth).
- Unresolved: exact GeoJSON boundaries and real imagery the user will supply.
- Unresolved: which 8 languages for voice alerts and how voice delivery is produced (TTS provider TBD).
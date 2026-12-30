# Scaled Vastu Floor Map Builder Implementation Plan

> **For agentic workers:** Implement task-by-task using strict TDD (`RED -> verify fail -> GREEN -> verify pass -> refactor`). Leave `antigravity/ui-support` untouched; work on `main`.

**Goal:** Add a complete, scaled floor-map creation & editing system to Jyoti's Vastu module so practitioners can start from plot dimensions (`width × depth` in ft), facing direction (`N`/`E`/`S`/`W`), or ready architectural layouts (`Empty`, `1 BHK`, `2 BHK`, `3 BHK`, `Office/Shop`), place/drag/resize measured rooms in real feet/inches, place the Main Entrance doorway, snap to a scaled 1 ft / 5 ft grid, view live room dimensions & Vastu feedback, and export the floor plan as crisp SVG/PNG blueprints.

**Architecture:** Extract pure scaled-blueprint geometry, templates, grid snapping, numeric room creation/resizing, compass wall labeling, and standalone SVG export into a zero-DOM helper module `src/core/floorPlan.ts` backed by `tests/floorPlan.test.ts`. Reuse Jyoti's existing `Property`, `coverage.ts`, `roomEdit.ts`, and `properties.ts` data contracts so saved floor plans round-trip in `localStorage` and work with all existing Vastu reports, print styles, and overlays. Extend `FloorEditor.tsx`, `FloorBuilderDialog` (embedded in `Vastu.tsx` / `FloorBuilder.tsx`), `Vastu.tsx`, and `floor.css` with interactive feet grid, Entrance doorway placement, quick room stamps, numeric resize, starter wizard, and SVG/PNG download.

**Tech Stack:** React 19, TypeScript 5.9, SVG/Canvas, Lucide icons, Vite, Vitest.

**Spec Basis:** User request ("add a system where we can create a floor map where we can build a floor plan" → "yes built it") anchored to `src/core/vastu.ts`, `src/core/coverage.ts`, `src/core/roomEdit.ts`, `src/core/properties.ts`, and `src/presentation/FloorEditor.tsx`.

## Global Constraints

- Do NOT modify calculation rules (`bearingOf`, `zoneAt`, `entryAt`, `checkBearing`, `coverage`, `aaya`) or break `src/core/properties.ts` validation (`validRoom`, `validate`, `p.size <= 120000` inches, `rooms.length`, `outline.length` `[3, 320]`).
- Zero new npm dependencies; SVG & PNG blueprint export must run 100% browser-local.
- All UI copy must be bilingual English + Hindi and responsive from `360px` to `1440px` without horizontal overflow.
- Strict TDD for every pure function in `src/core/floorPlan.ts` via `tests/floorPlan.test.ts`.

## Review Focus

1. Out-of-bounds or huge plot dimensions (`0`, negative, or `> 10,000 ft`): clamp cleanly so `aaya(p.size)` and `properties.ts` validation never throw.
2. Room placement or resize near plot boundary: clamp vertices inside `[0, 1]` and guarantee `validRoom(outline) === true` and `contains(outline, at) === true`.
3. Template layouts (`1bhk`, `2bhk`, `3bhk`, `office`, `empty`) across all 4 facings (`N`, `E`, `S`, `W`): zero overlapping or degenerate polygons, entrance on chosen facing edge, every room satisfies `validRoom` + `contains`.
4. Odd plot sizes & `geo` plots: `plotDimensionsFt` resolves `(widthFt, heightFt)` matching `p.aspect`, and `snapPointToFootGrid` stays clamped in `[0, 1]`.
5. SVG export with special XML characters (`&`, `<`, `>`) in property/room names or zero rooms/size: escapes XML cleanly and produces valid `<svg>`.

---

### Task 1: Pure Scaled Blueprint Engine (`src/core/floorPlan.ts`)

**Files:**
- Create: `src/core/floorPlan.ts`
- Test: `tests/floorPlan.test.ts`

**Interfaces:**
- Consumes: `Point`, `Property`, `Placement`, `Dimensions` (`src/core/vastu.ts`), `area`, `fullPlan`, `rectangle` (`src/core/coverage.ts`), `marker`, `validRoom`, `withShape` (`src/core/roomEdit.ts`), `Activity` (`src/data/vastu.ts`), `Lang` (`src/data/terms.ts`).
- Produces:
  - `export type PlotFacing = 'N' | 'E' | 'S' | 'W'`
  - `export type FloorTemplateId = 'empty' | '1bhk' | '2bhk' | '3bhk' | 'office'`
  - `export const PLOT_PRESETS: readonly { label: string; widthFt: number; heightFt: number }[]`
  - `export const ROOM_PRESETS: readonly { use: Exclude<Activity, 'entrance'>; widthFt: number; heightFt: number; industrial?: boolean }[]`
  - `export function plotDimensionsFt(p: Pick<Property, 'plan' | 'size' | 'geo' | 'aspect'>): { widthFt: number; heightFt: number } | null`
  - `export function applyPlotDimensions(p: Property, widthFt: number, heightFt: number): Property`
  - `export function formatFeetInches(feet: number): string`
  - `export function snapPointToFootGrid(pt: Point, widthFt: number, heightFt: number, stepFt?: number): Point`
  - `export function roomMetricsFt(outline: Point[], widthFt: number, heightFt: number): { widthFt: number; heightFt: number; areaSqFt: number; label: string }`
  - `export function addMeasuredRoom(p: Property, spec: { use: Exclude<Activity, 'entrance'>; name?: string; widthFt: number; heightFt: number; xFt?: number; yFt?: number }): { property: Property; index: number }`
  - `export function resizeRoomByFeet(p: Property, index: number, widthFt: number, heightFt: number): Property | null`
  - `export function edgeCompassLabels(northDeg: number): { top: 'N' | 'E' | 'S' | 'W'; right: 'N' | 'E' | 'S' | 'W'; bottom: 'N' | 'E' | 'S' | 'W'; left: 'N' | 'E' | 'S' | 'W' }`
  - `export function buildTemplateFloorPlan(opts: { template: FloorTemplateId; facing: PlotFacing; widthFt: number; heightFt: number; name?: string; client?: string; industrial?: boolean }): Property`
  - `export function floorPlanSvgDocument(p: Property, lang: Lang, opts?: { showGrid?: boolean; title?: string }): string`

- [ ] **Step 1: Write failing tests in `tests/floorPlan.test.ts`** covering `plotDimensionsFt`, `applyPlotDimensions` (clamping + `aaya` compatibility), `snapPointToFootGrid`, `roomMetricsFt`, `addMeasuredRoom` (auto-tiling without leaving plot bounds), `resizeRoomByFeet`, `edgeCompassLabels`, all 5 templates × 4 facings (`validRoom` + `contains` + no out-of-bounds), and `floorPlanSvgDocument` XML escaping.
- [ ] **Step 2: Run `npm test tests/floorPlan.test.ts` and confirm FAIL** (missing module).
- [ ] **Step 3: Implement `src/core/floorPlan.ts`** cleanly with small single-purpose helpers.
- [ ] **Step 4: Run `npm test tests/floorPlan.test.ts` and confirm PASS**.

### Task 2: Floor Map Starter Modal (`src/presentation/FloorBuilderModal.tsx`) & Entry Point in `Vastu.tsx`

**Files:**
- Create: `src/presentation/FloorBuilderModal.tsx`
- Modify: `src/presentation/Vastu.tsx`
- Test: `tests/floorPlan.test.ts` (if helper needed) + interactive browser verification.

**Interfaces:**
- Consumes: `buildTemplateFloorPlan`, `PLOT_PRESETS`, `PlotFacing`, `FloorTemplateId` (`src/core/floorPlan.ts`), `Property` (`src/core/vastu.ts`), `Lang` (`src/data/terms.ts`).
- Produces: `FloorBuilderModal` component accepting `{ lang, initialName, initialClient, industrial, onCreate: (prop: Property) => void, onCancel: () => void }`.

- [ ] **Step 1: Build `FloorBuilderModal.tsx`** (clean bilingual form with Property Name, Optional Client, Plot Size preset pills + Width/Depth ft numeric inputs, Facing direction selector `N/E/S/W`, Layout Template selector `Empty` / `1 BHK` / `2 BHK` / `3 BHK` / `Office / Shop`, live sq ft preview, and submit).
- [ ] **Step 2: Wire `Build floor map` button and `'builder'` modal dialog cleanly into `Vastu.tsx`** (launches `FloorBuilderModal`; submitting loads the built `Property`, resets image/dirty state cleanly, and immediately opens the interactive `FloorEditor` modal!).

### Task 3: Upgraded Scaled Blueprint Editor (`src/presentation/FloorEditor.tsx` & `src/presentation/floor.css`)

**Files:**
- Modify: `src/presentation/FloorEditor.tsx`
- Modify: `src/presentation/floor.css`

**Interfaces:**
- Consumes: `plotDimensionsFt`, `applyPlotDimensions`, `snapPointToFootGrid`, `roomMetricsFt`, `addMeasuredRoom`, `resizeRoomByFeet`, `edgeCompassLabels`, `formatFeetInches`, `floorPlanSvgDocument`, `ROOM_PRESETS` (`src/core/floorPlan.ts`).

- [ ] **Step 1: Upgrade `FloorEditor.tsx` canvas & toolbar**:
  - Add **`Entrance`** (`DoorOpen`) tool so users can place/drag `p.rooms[0]` (`Main entrance`) directly inside the floor plan builder and render a crisp architectural entrance marker + door arc on the plan.
  - Render dynamic **N / E / S / W** edge labels around the canvas perimeter following `p.north`.
  - Add **Feet Grid** (`showFeetGrid`) overlay (major 5 ft / minor 1 ft SVG grid lines) when plot dimensions exist, and snap rectangle/polygon/edit points cleanly to `1 ft` grid when `Snap` + `showFeetGrid` are enabled (holding `Alt` bypasses snap).
  - Render crisp **live room dimensions (`12' × 10'` & `ft²`)** inside/under room labels on the blueprint canvas.
- [ ] **Step 2: Upgrade `FloorEditor.tsx` sidebar & blueprint export**:
  - Add **"Plot size (ft)"** quick inline editor (`Width ft × Depth ft`) right inside the inspector so users can scale a blank/existing plan anytime.
  - Add **"Quick add room"** palette (`ROOM_PRESETS`) + **exact `Width × Length (ft)` numeric resize** inputs for the selected room (`Resize`).
  - Add **"Export SVG"** and **"Export PNG"** buttons in the footer using `floorPlanSvgDocument` + offscreen canvas rasterization.
- [ ] **Step 3: Style cleanly in `src/presentation/floor.css`** for desktop and mobile (`<= 850px`, `<= 570px`), preserving high contrast and `>= 38px` touch targets without horizontal overflow.

### Task 4: Verification, Documentation & Branch Integration

**Files:**
- Modify: `docs/VASTU.md` (document the Floor Map Builder, presets, foot grid, Entrance placement, and SVG/PNG export concisely).
- Verify: `npm test`, `npm run build`, `git diff --check`, and live browser QA on `http://localhost:5175/` across `1440px` and `360px` in EN & HI.
- Commit cleanly on `main` and push `origin/main`.

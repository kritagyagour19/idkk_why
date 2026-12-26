# Vastu Phase 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or subagent-driven-development) with strict TDD (`test-driven-development`). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement two-way Google Earth Pro `.kml`/`.kmz` import/export, *Bhoomi Vibhajan* 16-zone area bars, complete bilingual site-test audits, and rule-linked non-structural Vastu remedies in Jyoti.

**Architecture:** Extend `Property` (`GeoPlot`, `plan: 'geo'`) and `Site` (`SiteTests`) backward-compatibly in `src/core/`, add pure browser-local TypeScript engines (`src/core/kml.ts`, `src/core/siteTests.ts`, `src/core/remedies.ts`) backed by clean bilingual datasets (`src/data/siteTests.ts`, `src/data/remedies.ts`), and integrate UI panels and print/mobile styles into `src/presentation/`. No external NPM packages, no server/API keys, and no private handout attributions in git.

**Tech Stack:** React 19, TypeScript 5.9, Vitest 4.1, Vite 7, browser `DOMParser`, `DecompressionStream('deflate-raw')`, HTML Canvas 2D, SVG.

**Spec:** `docs/superpowers/specs/2026-12-26-vastu-earth-remedies-site-design.md`

## Global Constraints
- Run 100% client-side in browser (`localStorage` key `jyoti.properties.v1`, no remote network fetches or API keys).
- Preserve all pre-Phase-3 `jyoti.properties.v1` saved properties without migration breakage.
- Do not modify Astrology or Numerology calculation engines.
- Keep `src/data/` strictly limited to clean bilingual EN/HI rules derived from verified tables without raw slide watermarks or personal contact info.
- Keep mobile touch targets `>= 44 × 44 px`, `0px` horizontal overflow (`360px`–`1440px`), and crisp A4 color + grayscale printing.

## Review Focus
1. Malformed or non-closed KML polygons, swapped `(lat, lon)` input vs KML `lon,lat,0`, `<innerBoundaryIs>` holes, and rotated `<GroundOverlay>` exceeding `[0, 1]` bounds.
2. Concave L-shaped/U-shaped plots whose shoelace centroid sits outside the polygon boundary and rotating-calipers OBB alignment when one corner cut shifts minimum area angles.
3. Backward compatibility of `validSite()` and `properties()` when loading legacy saved properties lacking `geo` or `tests` or containing single-string `fields`.
4. Corrupted, uncompressed (`STORE`), deflated (`DEFLATE`), or oversized (`> 25 MB`) `.kmz` ZIP buffers and missing image references.
5. `remediesForProperty()` suppression of residential conflict remedies in `site.industrial === true`, avoiding *Stopper Oil* on `NE` kitchens, and avoiding duplicate remedies when multiple rules match the same zone/location.

---

### Task 1: Core Type Extensions, `aayaFromArea`, and Persistence Validation

**Files:**
- Modify: `src/core/vastu.ts`
- Modify: `src/core/site.ts`
- Modify: `src/core/properties.ts`
- Create: `tests/coreSchemas.test.ts`

**Interfaces:**
- Produces `GeoPlot`, `Property` (`plan: 'blank' | 'illustration' | 'local' | 'geo'`, `geo?: GeoPlot`), `aayaFromArea(areaSqFt: number)` in `src/core/vastu.ts`
- Produces `TriCheck`, `SurroundingFlag`, `SiteTests`, updated `Site` & `validSite()` in `src/core/site.ts`
- Updates `validate()` and `saveProperty()` in `src/core/properties.ts` to persist `geo` cleanly

- [ ] **Step 1: Write failing tests in `tests/coreSchemas.test.ts`**
  - Verify `aayaFromArea(2400)` returns `{ area: 2400, aaya: 0, vyaya: 0, number: null, direction: null }` and `aayaFromArea(1215)` returns `{ area: 1215, aaya: 7, vyaya: 5, number: null, direction: null }`; rejects `<= 0` or non-finite values.
  - Verify `validSite()` accepts valid `SiteTests` (all enums + `surroundings` + tri-state `readiness`), accepts legacy sites without `tests`, and rejects invalid nested keys/enums.
  - Verify `properties()` / `saveProperty()` round-trips `plan: 'geo'` with `geo: GeoPlot` (`boundary` in `[0,1]`), preserves pre-Phase-3 v1 records without `geo` or `tests`, and rejects out-of-range coordinates (`lat > 90`, `boundary` `< 3` vertices or `x > 1`).
- [ ] **Step 2: Run `npx vitest run tests/coreSchemas.test.ts`** -> confirm FAIL (missing symbols/validation).
- [ ] **Step 3: Implement `GeoPlot` & `aayaFromArea` in `src/core/vastu.ts`, `SiteTests` & `validSite()` in `src/core/site.ts`, and `validate()`/`saveProperty()` updates in `src/core/properties.ts`** (keeping `inspect()`, `bearingOf()`, and `aaya()` rectangular behavior untouched).
- [ ] **Step 4: Run `npm test`** -> confirm ALL tests pass (`coreSchemas.test.ts` + existing 12 suites).
- [ ] **Step 5: Commit** -> `git add src/core/vastu.ts src/core/site.ts src/core/properties.ts tests/coreSchemas.test.ts && git commit -m "Extend Vastu property schemas for Google Earth geo plots and site tests"`

---

### Task 2: Google Earth Pro KML / KMZ Engine (`src/core/kml.ts`)

**Files:**
- Create: `src/core/kml.ts`
- Create: `tests/kml.test.ts`

**Interfaces:**
- Consumes: `GeoPlot`, `Point`, `Property`, `Inspection`, `entries`, `zones`, `labelUse`
- Produces:
  - `unzipKmz(bytes: ArrayBuffer): Promise<{ kmlText: string; images: Map<string, Uint8Array> }>`
  - `parseKml(xmlText: string): ParsedKml` (`polygons`, `lines`, `points`, `overlay`)
  - `buildGeoPlot(parsed: ParsedKml, options?: { polygonIndex?: number; overlayDims?: { width: number; height: number } }): GeoProjectionResult`
  - `zoneAreas(boundary: Point[], holes: Point[][], center: Point, aspect: number): ZoneArea[]`
  - `suggestCornersFromPolygon(boundary: Point[], holes: Point[][], frameWidthFt: number, frameHeightFt: number): { corners: Partial<Record<'NW'|'NE'|'SW'|'SE', 'cut'|'extension'>>; westCut: boolean }`
  - `exportKml(property: Property, checks: Inspection[], options: { radiusM?: number; docName?: string }): string`
  - `projectLatLonToFrame(lat: number, lon: number, geo: GeoPlot): Point`

- [ ] **Step 1: Write failing tests in `tests/kml.test.ts`**
  - Rectangular `100 ft × 60 ft` synthetic KML polygon -> `areaSqFt ≈ 6000 (±15)`, `obbWidthFt ≈ 100`, `obbHeightFt ≈ 60`, rectangularity ratio `>= 0.96`, centroid at `(0.5, 0.5)`.
  - `22°`-rotated `100 ft × 60 ft` synthetic KML polygon -> OBB detects true `100 × 60` (`ratio >= 0.96`), unlike axis-aligned bbox.
  - Polygon with `<innerBoundaryIs>` courtyard hole -> `areaSqFt === outer - hole` and `sum(zoneAreas.map(z => z.areaSqFt)) ≈ areaSqFt (< 0.5%)`.
  - Concave `C`/`L` polygon -> detects centroid outside outer boundary flag (`centroidOutside: true`).
  - `suggestCornersFromPolygon`: NE cut -> ONLY `NE: 'cut'` (no false `NW`/`SE` extensions); NE wing extension -> ONLY `NE: 'extension'`; West mid-notch -> `westCut: true`.
  - `<LineString>` frontage invariance: reversing vertex order produces identical `frontageDeg`.
  - `unzipKmz`: synthetic minimal `.kmz` ZIP (`STORE` and `DEFLATE` via `zlib.deflateRawSync`) extracts `doc.kml` + image bytes cleanly; rejects bad magic / `> 25MB`.
  - `exportKml`: emits valid XML with `lon,lat,0`, 16 zones, 32 entrance points, and handles `plan === 'local'` (`north = 30°`, `radiusM = 50`).
- [ ] **Step 2: Run `npx vitest run tests/kml.test.ts`** -> confirm FAIL (`Cannot find module '../src/core/kml'`).
- [ ] **Step 3: Implement `src/core/kml.ts`**
  - ZIP EOCD/central-directory parser + `DecompressionStream('deflate-raw')` (Node 22+ & modern Chromium both provide global `DecompressionStream`).
  - Tangent-plane WGS84 projection (`M_lat`, `111320 * cos(lat)`), Shoelace signed area & centroid (multiplying outer minus holes), union frame for `<GroundOverlay>` + `<Polygon>`/`<Point>`, minimum OBB via rotating calipers over outer hull edges.
  - Sutherland–Hodgman wedge clipper against all 16 directional sectors around `center`.
  - Length-weighted wall-orientation angle mod `90°` snapped to cardinal frame + mutually-exclusive `3×3` corner/westCut classifier.
  - Complete KML 2.2 XML serializer (XML-escaping names/notes cleanly).
- [ ] **Step 4: Run `npm test`** -> confirm all `tests/kml.test.ts` and existing suites pass.
- [ ] **Step 5: Commit** -> `git add src/core/kml.ts tests/kml.test.ts && git commit -m "Add local Google Earth Pro KML/KMZ parser, geometry clipper and exporter"`

---

### Task 3: Site Tests Dataset, Engine & Recommendations Integration

**Files:**
- Create: `src/data/siteTests.ts`
- Create: `src/core/siteTests.ts`
- Modify: `src/core/site.ts` (`siteAdvice` includes `evaluateSiteTests`)
- Create: `tests/siteTests.test.ts`

**Interfaces:**
- Produces EN/HI dictionaries (`soilFillLabels`, `waterRetentionLabels`, `waterSpinLabels`, `smellLabels`, `excavationFindLabels`, `lampTestLabels`, `prishthaBhumiLabels`, `soilClassLabels`, `dowsingLabels`, `stressSignLabels`, `vithiShoolaLabels`, `basementLabels`, `surroundingLabels`, `readinessLabels`, `bhoomiRings`) in `src/data/siteTests.ts`
- Produces `evaluateSiteTests(tests: SiteTests | undefined, lang: Lang): Advice[]` in `src/core/siteTests.ts`
- Integrates into `siteAdvice()` in `src/core/site.ts`

- [ ] **Step 1: Write failing tests in `tests/siteTests.test.ts`**
  - Verify verdicts for every `SiteTests` option: `soilFill` (`overflow`→`match`, `equal`→`mixed`, `less`→`review`), `waterRetention`, `waterSpin`, `smell`, `excavationFinds`, `lampTest`, `prishthaBhumi` (`kurma`→`match`, `gaja`→`mixed`, `daitya`/`naga`→`review`), `soilClass`, `dowsingStatus` + `stressSigns` thresholds (`>=3`→`review`, `1..2`→`mixed`), `vithiShoola` (4 positive vs 4 review directions), `basement` (`N_E_NE`→`match`, `S_W_SW`→`review`), `surroundings` flags, and tri-state `readiness` (`'ok'` emits no `Recommendations` review while `'issue'` emits `review`).
  - Verify both English and Hindi produce non-empty titles, details, and citations, and integrate cleanly into `siteAdvice()`.
- [ ] **Step 2: Run `npx vitest run tests/siteTests.test.ts`** -> confirm FAIL.
- [ ] **Step 3: Implement `src/data/siteTests.ts`, `src/core/siteTests.ts`, and hook `evaluateSiteTests(site.tests, lang)` into `siteAdvice()` in `src/core/site.ts`.**
- [ ] **Step 4: Run `npm test`** -> confirm ALL tests pass.
- [ ] **Step 5: Commit** -> `git add src/data/siteTests.ts src/core/siteTests.ts src/core/site.ts tests/siteTests.test.ts && git commit -m "Add bilingual Vastu site test datasets and deterministic verdicts"`

---

### Task 4: Remedies Dataset (`src/data/remedies.ts`) & Rule Engine (`src/core/remedies.ts`)

**Files:**
- Create: `src/data/remedies.ts`
- Create: `src/core/remedies.ts`
- Create: `tests/remedies.test.ts`

**Interfaces:**
- Consumes: `Property`, `Inspection`, `Advice`, `zones`, `elements`, `devtas`, `industrialUses`
- Produces:
  - `roomElements`, `zoneRemedies` (`16` entries), `devtaRemedies` (`45` entries), `oilRemedies` (`10` scenarios), `topicGuides` (`6` EN/HI guides), `elementBridge(from, to)`
  - `remediesForProperty(property: Property, checks: Inspection[], siteAdvice: Advice[], lang: Lang): RemedyCard[]`

- [ ] **Step 1: Write failing tests in `tests/remedies.test.ts`**
  - Verify completeness: all 16 zones in `zones` exist in `zoneRemedies` with exact element metals; all 45 IDs in `devtas` exist in `devtaRemedies`; no missing EN/HI pairs.
  - Verify `elementBridge`: test all 10 unordered pairs across `['water','air','fire','earth','space']`, confirming `water↔fire` returns `'air'` (`Green`/`Stainless steel`).
  - Verify `Kitchen` in `NNE` (`review`): generates `Air` bridge (`Green`/`Stainless steel`) + `wrong_kitchen_zone` / directional guidance; `Kitchen` in `NE` (`mixed`): generates `ne_kitchen` (`Universal Oil`, NO `Stopper Oil`) + `Air` bridge; `Kitchen` at `center` or `BR:'kitchen'`: generates `brahmasthan_kitchen` (`Center Oil` + `Universal Oil`).
  - Verify `Preferred` (`match`) placements emit zero corrective cards.
  - Verify Industrial mode: ignores residential conflict on `incompatible` placements, adapts `temple` to `W` first / `NE` fallback, generates cards for `review` `site.gate` / industrial doors (`rawDoor`, `inward`, `dispatch`).
  - Verify `SiteTests` triggers (`vithiShoola` review, `dowsingStatus`/`emf_nearby`, `basement`, `soilFill`/`excavationFinds`, `gaja`/`daitya`/`naga`, `dead_end`) emit expected non-structural cards.
- [ ] **Step 2: Run `npx vitest run tests/remedies.test.ts`** -> confirm FAIL.
- [ ] **Step 3: Author `src/data/remedies.ts` and `src/core/remedies.ts` cleanly using verified course tables & element logic (zero private attributions/watermarks).**
- [ ] **Step 4: Run `npm test`** -> confirm ALL tests pass.
- [ ] **Step 5: Commit** -> `git add src/data/remedies.ts src/core/remedies.ts tests/remedies.test.ts && git commit -m "Add bilingual Vastu remedies dataset and contextual rule matching"`

---

### Task 5: Google Earth Pro UI (`EarthTools.tsx`, `ZoneBars.tsx`) & `VastuDial` Geo Overlay

**Files:**
- Create: `src/presentation/EarthTools.tsx`
- Create: `src/presentation/ZoneBars.tsx`
- Modify: `src/presentation/VastuDial.tsx`

**Interfaces:**
- `VastuDial`: supports `plan === 'geo'`, renders `geo.boundary` & `holes` inside `{...box}`, clips 16-zone & 5-element sector overlays cleanly to the geo boundary (using SVG `<clipPath>` / polygon path) when `geo.boundary` exists!
- `ZoneBars`: renders 16-zone *Bhoomi Vibhajan* area bars (`sq ft`, `%`, low/balanced/high state) dynamically computed via `zoneAreas()`, plus opt-in `Include zone areas in print` checkbox and advisory **`Apply boundary estimate`** button using `suggestCornersFromPolygon()`.
- `EarthTools`: `.kml`/`.kmz` upload flow (canvas rotation normalization for `<GroundOverlay>`, multi-polygon selector, `<Point>` confirmation checklist with Replace/Append radio, name input when creating from Sample) + `Export KML` flow (`lat, lon` decimal input + offline GeoNames city fill + `radiusM` slider/input + download `.kml`).

- [ ] **Step 1: Implement `src/presentation/ZoneBars.tsx`, `src/presentation/EarthTools.tsx`, and update `src/presentation/VastuDial.tsx`** (all new labels bilingual `t(en, hi)` with accessible labels & `>= 44×44 px` controls).
- [ ] **Step 2: Run `npm run build && npm test`** -> verify TypeScript compilation & test suite pass.
- [ ] **Step 3: Commit** -> `git add src/presentation/EarthTools.tsx src/presentation/ZoneBars.tsx src/presentation/VastuDial.tsx && git commit -m "Add Google Earth Pro KML UI, Bhoomi Vibhajan zone bars and geo compass overlay"`

---

### Task 6: `SiteTestsView.tsx`, `RemediesView.tsx`, `VastuStudy` 6 Tabs & `Vastu.tsx` Wiring

**Files:**
- Create: `src/presentation/SiteTestsView.tsx`
- Create: `src/presentation/RemediesView.tsx`
- Modify: `src/presentation/VastuStudy.tsx`
- Modify: `src/presentation/VastuReport.tsx`
- Modify: `src/presentation/Vastu.tsx`

**Interfaces:**
- `VastuStudy.tsx`: renders 6 tabs (`Layout`, `45 Devtas`, `Plot & Site`, `Industrial`, `Remedies`, `Recommendations`), houses `ZoneBars` + `SiteTestsView` under `Plot & Site`, houses `RemediesView` under `Remedies`, adds `showRemedies` (`Hide/Show remedies`, default `true`) toggle + remedy summary block inside `Recommendations`, preserves `Industrial` tab 100% intact.
- `VastuReport.tsx`: `Measurements` accepts optional `geo?: GeoPlot` and renders surveyed geodesic plot area + `aayaFromArea` cleanly alongside optional rectangular `Dimensions`.
- `Vastu.tsx`: treats `plan === 'geo'` as `hasPlan = true`; locks `North` alignment read-only at `0°` when `plan === 'geo'`; gates `scanPlan` off `.kmz` satellite rasters (`!image || p.plan === 'geo'`); integrates `EarthTools` import/export modals & clean merge rules (`geo` → `'local'` confirmation preserving anchor lat/lon); updates property profile badge to indicate Geo/KML when `plan === 'geo'`.

- [ ] **Step 1: Implement `SiteTestsView.tsx` & `RemediesView.tsx`**, wire into `VastuStudy.tsx`, `VastuReport.tsx`, and `Vastu.tsx`.
- [ ] **Step 2: Run `npm test && npm run build`** -> verify TypeScript (`tsc --noEmit`), bundle, and all unit tests pass cleanly.
- [ ] **Step 3: Commit** -> `git add src/presentation/SiteTestsView.tsx src/presentation/RemediesView.tsx src/presentation/VastuStudy.tsx src/presentation/VastuReport.tsx src/presentation/Vastu.tsx && git commit -m "Integrate Site Tests, Remedies and KML Earth tools into Vastu workspace"`

---

### Task 7: Mobile Touch Targets, Responsive CSS & Grayscale A4 Print Styling

**Files:**
- Modify: `src/presentation/site.css`
- Modify: `src/presentation/vastu.css`
- Modify: `src/presentation/print.css`

- [ ] **Step 1: Update `site.css` & `vastu.css`** for crisp 6-tab `3 × 2` mobile wrapping (`min-height: 44px`), accessible `ZoneBars`, `EarthTools`, `SiteTestsView`, and `RemediesView` mobile cards (`360px`–`1440px`), ensuring `0px` horizontal overflow and `>= 44×44 px` touch targets across new interactive buttons/checks.
- [ ] **Step 2: Update `src/presentation/print.css`** (`main .vastu ...`) so `ZoneBars` (opt-in `.include-zone-bars`), `SiteTests` summaries, and `Remedies` cards inside `Recommendations` paginate cleanly (`break-inside: avoid` on individual cards, `break-after: avoid` on section titles, `box-decoration-break: clone` across page seams) with clear grayscale borders and legible inks.
- [ ] **Step 3: Verify via `npm test && npm run build && git diff --check` and inspect headless Chrome A4 PDFs (normal + grayscale).**
- [ ] **Step 4: Commit** -> `git add src/presentation/site.css src/presentation/vastu.css src/presentation/print.css && git commit -m "Style Vastu Phase 3 UI for responsive mobile and grayscale A4 print"`

---

### Task 8: Docs Sync, Live Browser Responsive QA (`360–1440px`), Final Code Review & Completion Check

**Files:**
- Modify: `PRODUCT.md`, `README.md`, `docs/VASTU.md`, `docs/glossary.md`, `docs/label-review.md`, `docs/ui-checks.md`

- [ ] **Step 1: Update `PRODUCT.md`, `README.md`, `docs/VASTU.md`, and Vastu `docs/glossary.md` / `docs/ui-checks.md`** accurately documenting two-way KML/KMZ round-trip, *Bhoomi Vibhajan*, Site Tests, and non-structural Remedies disclaimers.
- [ ] **Step 2: Run full test & build suite (`npm test && npm run build && git diff --check`)** + headless browser verification at `360px`, `390px`, `768px`, and `1440px` in EN/HI (including real KML/KMZ import/export round-trip, Site Tests, Remedies tab, Hide/Show Remedies, Save/Reopen, and Chrome A4 Color + Grayscale PDF export!).
- [ ] **Step 3: Dispatch final fresh Code Reviewer (`requesting-code-review`) on `580a34f..HEAD`**, fix any Critical/Important findings via TDD, run final verification suite, commit & push `main` cleanly (`git status` clean).

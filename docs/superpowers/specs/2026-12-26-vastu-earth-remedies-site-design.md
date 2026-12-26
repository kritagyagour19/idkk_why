# Design Spec — Vastu Phase 3: Google Earth Pro KML/KMZ Integration, Site Tests & Remedies

- **Date:** 2026-12-26
- **Branch:** `main`
- **Status:** Ready for User Approval
- **Scope:** Browser-local React + TypeScript additions to Jyoti's Vastu module covering (1) two-way Google Earth Pro `.kml`/`.kmz` import/export and *Bhoomi Vibhajan* 16-zone area balancing, (2) complete bilingual site-audit & pre-construction checks (*Bhumi Pariksha*, *Prishtha Bhumi* & Soil classes, *Bhoomi Vibhajan*, *Geopathic Stress & Dowsing*, *Vithi Shoola*, *Basement*, *Existing Vastu* surroundings, and *Sanskar / Registry / Land Selling* checklists), and (3) rule-linked non-structural Vastu remedies (*5-Element / Zone Balancing*, *45-Devta Reference Treatments*, *Essential Oils*, *Mirrors*, *Symbols / Swastik / Mandne*, *Mandir & Yantra*, *Mercury Injection*, *Flags & Usara*).

---

## 1. Intent & Why

Practitioners already inspect single-point room bearings, 45 Devtas, plot outlines, and industrial layouts in **Jyoti**, but real field consultations face three gaps:
1. Calibrating a floor plan or phone compass visually risks true-north error and misses true geodesic area and polygon symmetry on irregular land parcels.
2. Practitioners need structured on-site records for soil tests, geopathic stress, dowsing, road T-junctions (*Vithi Shoola*), basements, nearby structures, and pre-purchase readiness alongside room bearings.
3. Flagged zones, corners, and Devta obstructions immediately raise non-structural adjustment questions (element balancing, metals, colours, objects, essential oils, mirror balancing, Devta offerings) currently outside the app.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Two-Way Google Earth Pro `.kml` / `.kmz` Round-Trip (`Approach A`):**
  - Import `.kml` and `.kmz` exports locally in-browser (`Polygon` with optional `<innerBoundaryIs>` holes, `LineString` frontage path, `Point` placemarks via confirmation preview, and `.kmz` `GroundOverlay` rasters).
  - Project WGS84 coordinates into a True-North (`0°`) local tangent plane anchored at the polygon's geodesic centroid, computing true area (`sq ft`), perimeter, minimum Oriented Bounding Box (OBB) dimensions, frontage azimuth, *Bhoomi Vibhajan* 16-zone area shares, and rectangular `Aaya & Vyaya` where applicable.
  - Export valid KML 2.2 Vastu Chakra overlays (`True North`, `16` zones, `32` entrance sectors, plot boundary, placement markers) positioned at `(lat, lon)` for satellite verification inside Google Earth Pro desktop.
- **Complete Site Audit Engine & Persistence:** Bilingual (`EN` / `HI`) deterministic verdicts across all site-test modules integrated into `Recommendations` and A4 printing.
- **Complete Rule-Linked Non-Structural Remedies & Guides:** Match active property findings (`Review` / `Mixed notes` rooms, corners, `westCut`, Devtas, basements, road hits, geopathic stress, soil/excavation flags) cleanly to verified bilingual non-structural adjustments, toggleable in `Recommendations` & A4 printouts.
- **Backward Compatibility & Privacy:** Preserve all existing `jyoti.properties.v1` saved properties; execute 100% in the browser with zero external API keys, network calls, private client records, or raw slide watermarks/attributions in git.

### Non-Goals
- No live embedded Google Maps JS SDK, satellite tile fetching, or OS IPC with Google Earth Pro desktop.
- No structural demolition advice or outcome guarantees.
- No changes to Astrology or Numerology engines in this phase.

### Anti-Goals
- No heavy ZIP/GIS NPM dependencies when standard `DOMParser` and a small ZIP/`DecompressionStream('deflate-raw')` helper handle `.kmz` offline.
- No automatic Tesseract wall scanning on `.kmz` satellite photos.

---

## 3. Architectural Approaches Considered

1. **Selected — Approach A (Two-Way `.kml` / `.kmz` Round-Trip + Tangent-Plane Geometry):** Zero API keys, 100% offline, exact geodesic True North/area/centroid, visual satellite verification in Google Earth Pro.
2. **Rejected — Approach B (Manual Coordinate/Heading Entry + Export-Only KML):** Misses polygon vertices, centroid, corner irregularity detection, and 16-zone clipping.
3. **Rejected — Live Online Map APIs:** Requires paid keys, network dependency, and violates Jyoti's offline product architecture (`PRODUCT.md`).

---

## 4. Settled Design Calls (`[Our Call]` — Summary for Approval)

1. **Six-Tab Navigation Keeping `Industrial` Intact:**
   `Layout` · `45 Devtas` · `Plot & Site` · `Industrial` · `Remedies` · `Recommendations` *(HI: `नक्शा` · `45 देवता` · `भूखंड व भूमि` · `औद्योगिक` · `उपाय` · `सुझाव`)*. `Plot & Site` houses Plot outlines/corners/`westCut`/`PlotPreview`, *Bhoomi Vibhajan* 4-ring table + 16-zone area bars, and Site Tests. `Industrial` retains all Phase 2 controls untouched. Tabs wrap `3 × 2` at `360px` (`min-height: 44px`) and sit in one row at `>= 768px`.
2. **Spatial Plan Behavior for `plan: 'geo'`, `north` Lock & `'geo' → 'local'` Switching:**
   - `VastuDial.tsx` and `Vastu.tsx` treat `plan: 'geo'` as spatially mapped (`mapped = plan === 'illustration' || plan === 'geo' || !!image`; `hasPlan = mapped`).
   - `Property.north` is locked read-only at `0°` on `plan: 'geo'` (with clear explanation that Earth Pro coordinates already define True North; `Set centre` remains editable).
   - `.kmz` `<GroundOverlay>` rasters skip automatic `scanPlan` wall/OCR scanning (manual `"Scan rooms"` button remains optional). If `<GroundOverlay>` accompanies `<Polygon>` or `<Point>` geometries, fit `[0, 1] × [0, 1]` to the **union** north-up bounding frame (canvas-baking `<rotation>` and padding transparent margin onto the union frame) so every polygon vertex and point strictly satisfies `[0, 1]` bounds with exact pixel-to-coordinate alignment.
   - Attaching a manual raster floor plan (`'local'`) onto a `'geo'` property preserves `geo: { lat, lon, geoOrigin: { x: 0.5, y: 0.5 }, frameWidthFt: 0, frameHeightFt: 0 }` **only** as an optional lat/lon anchor after confirming replacement of polygon boundaries (`boundary`, `holes`, `areaSqFt`, `perimeterFt`, `frontageDeg`, `obb*` stripped). Export KML for `'local'` and `'blank'` plans centers cleanly on `(geo.lat, geo.lon)` using user-selected `radiusM` (`default 50 m`) and places pins radially at each placement's exact true-north bearing (`check.bearing`) without frame-aspect skew.
3. **KML Import Merge Behavior (`Polygon`, Holes, Frontage Line, `<Point>`):**
   - Multiple `<Polygon>`s default to the largest valid polygon with a polygon selector in the Import preview modal; `<innerBoundaryIs>` holes subtract area/centroid/zone-clipping.
   - `<LineString>` frontage computes normalized `centroid → nearestLinePoint` azimuth `[0, 360)`, completely invariant to `A→B` vs `B→A` vertex ordering.
   - Importing a `.kml`/`.kmz` `<Polygon>` onto an active real property clears any prior raster `image` (unless replaced by the `.kmz` `GroundOverlay`), sets `plan = 'geo'`, `north = 0`, `center = geoOrigin`, and converts any kept `(x, y)` `Point` rooms to their manual `bearing` (`number`) beforehand (just like `attach()`) so old drawing pixels are never mis-projected onto the satellite plot. On sample properties (`!p.name`), sample rooms are discarded cleanly after requesting a property name.
   - `<Point>` placemarks open an Import confirmation checklist pre-mapped via `labelUse(name, industrial)` (or `'entrance'` match) with a user choice: **`Replace rooms (updating Main entrance if mapped)`** vs **`Append rooms (keeping sole entrance in rooms[0])`**. When appending a `<Point>`-only KML onto an existing `plan: 'geo'` property (`geo.boundary` present), points project directly into the existing `geo` frame (converting any point outside `[0, 1]` to a manual `bearing` cleanly) without overwriting `geo.boundary`. When `<Point>`-only KML starts fresh (no `geo.boundary`), build a `20%`-padded bounding box (`min 100 ft`) for `plan: 'geo'`.
4. **Advisory `suggestCornersFromPolygon`, Dynamic `ZoneArea[]` & Concave Plots:**
   - `ZoneArea[]` (`16` zone percentage bars) and `suggestCornersFromPolygon()` recompute dynamically from `(geo.boundary, geo.holes, center, aspect, north)` whenever `Set centre` shifts, staying strictly synced with `Export KML` rays.
   - `suggestCornersFromPolygon()` **never** silently overwrites `site.corners` or `site.westCut`; it shows an advisory banner inside `Plot & Site` with an explicit **`Apply boundary estimate`** button.
   - `ZoneArea[]` bars are analytical visual comparisons (not unsolicited `Advice` rows in `Recommendations`); `Remedies` triggers directional cut/extension guidance only when corners/`westCut` are recorded on `Site` (while letting users browse all `16` zones manually in `Remedies`).
   - Concave plots whose shoelace centroid falls outside `boundary` initialize `center` at the shoelace centroid with an informational warning (`"Geometric centroid lies outside the plot boundary — verify Brahmasthan manually."`).
5. **OBB Rectangularity & Non-Rectangular `Aaya & Vyaya`:**
   - Rectangularity checks `areaSqFt / (obbWidthFt * obbHeightFt) >= 0.96` using the polygon's minimum-area Oriented Bounding Box (OBB), working accurately even for plots tilted off cardinal axes.
   - When rectangular and both OBB sides `<= 10,000 ft`, KML import populates `Property.size` (`length >= width` whole inches). Otherwise existing manual interior room dimensions stay preserved (or unset on fresh import), `Measurements` shows `geo.areaSqFt`, and `aayaFromArea(Math.round(areaSqFt))` displays `area mod 8` / `(area * 3) mod 8` cleanly with `direction: null`.
6. **Remedies & ZoneBars Print Defaults + Industrial Adaptation:**
   - `showRemedies` defaults **`true`** in `Recommendations` with an ephemeral **`Hide remedies` / `Show remedies`** toggle (mirroring Astrology's `Hide calculations`).
   - The `ZoneBars` A4 print block defaults **`false`** (`Include zone areas in print` checkbox in `Plot & Site`, mirroring `Baladi Avastha`'s opt-in print toggle so standard residential reports remain compact).
   - When `site.industrial === true`, `remediesForProperty()` suppresses residential-only conflict rules for non-industrial uses (`incompatible`), adapts `temple` remedies to prefer `West` (`NE` alternative), evaluates industrial doors/gates (`gate`, `rawDoor`, `inward`, `dispatch` rated `review`), and applies industrial zone-metal/oil/site remediation.
7. **Tri-State Site Readiness & Disclaimers:**
   - Readiness checklist items use `'ok' | 'issue'` (`undefined` = not checked); only `'issue'` items generate `Advice` rows in `Recommendations`. Update `PRODUCT.md`, `README.md`, and `docs/VASTU.md` disclaimers cleanly to cover traditional non-structural Vastu references.

---

## 5. Detailed Technical Design

### 5.1 Extended Data Types & Storage Validation (`src/core/vastu.ts`, `src/core/site.ts`, `src/core/properties.ts`)

```ts
export type GeoPlot = {
  lat: number           // Anchor/centroid latitude [-90, 90]
  lon: number           // Anchor/centroid longitude [-180, 180]
  geoOrigin: Point      // Normalized [0,1] canvas point corresponding to (lat, lon)
  frameWidthFt: number  // Scale in feet across [0..1] X when plan === 'geo' (0 when manual lat/lon anchor)
  frameHeightFt: number // Scale in feet across [0..1] Y when plan === 'geo' (0 when manual lat/lon anchor)
  obbWidthFt?: number   // Minimum-area OBB long/short sides (ft)
  obbHeightFt?: number
  areaSqFt?: number     // Geodesic outer-minus-holes area (sq ft)
  perimeterFt?: number  // Outer perimeter (ft)
  frontageDeg?: number  // Centroid-to-frontage-line bearing [0, 360)
  boundary?: Point[]    // Normalized [0, 1] vertices (3..5000) when plan === 'geo'
  holes?: Point[][]     // Normalized [0, 1] inner courtyard rings
}
// Property adds: plan: 'blank' | 'illustration' | 'local' | 'geo'; geo?: GeoPlot
```

```ts
export type TriCheck = 'ok' | 'issue'
export type SurroundingFlag = 'tall_N_E' | 'temple_shadow' | 'above_bank' | 'dead_end' | 'power_pylon' | 'thorny_trees'
export type SiteTests = {
  soilFill?: 'overflow' | 'equal' | 'less'
  waterRetention?: 'full' | 'partial' | 'empty'
  waterSpin?: 'cw' | 'ccw' | 'still'
  smell?: 'pleasant' | 'neutral' | 'foul'
  excavationFinds?: ('clear' | 'bricks' | 'charcoal' | 'bones' | 'anthill')[]
  lampTest?: 'steady_ne' | 'burns_well' | 'extinguishes'
  prishthaBhumi?: 'kurma' | 'gaja' | 'daitya' | 'naga'
  soilClass?: 'brahmin_white' | 'kshatriya_red' | 'vaishya_yellow' | 'shudra_black' | 'marshy_saline' | 'rocky_uneven'
  dowsingStatus?: 'clear' | 'mild' | 'strong'
  stressSigns?: ('cracks' | 'damp' | 'bent_trees' | 'pests' | 'emf_nearby' | 'pet_avoidance')[]
  vithiShoola?: 'none' | 'N_NE' | 'E_NE' | 'S_SE' | 'W_NW' | 'N_NW' | 'E_SE' | 'S_SW' | 'W_SW'
  basement?: 'none' | 'whole' | 'N_E_NE' | 'S_W_SW' | 'partial_other'
  surroundings?: SurroundingFlag[]
  readiness?: {
    shilanyasLeveled?: TriCheck      // 16 Sanskar / Plinth water level
    boundariesVerified?: TriCheck    // Corner & west survey check
    titleDocsChecked?: TriCheck      // Registry / Vastu permission readiness
    approachUnblocked?: TriCheck     // Clean road access / prior site use check
    drainageSlopeVerified?: TriCheck // Land slope toward N / NE / E
  }
}
```
- Preserve all legacy `jyoti.properties.v1` saved JSON records cleanly in `validSite()` and `validate()`.

---

### 5.2 Google Earth Pro Engine (`src/core/kml.ts`)

1. **`unzipKmz(buffer)`:** Standard ZIP EOCD + central-directory scan supporting `method 0` (`STORE`) & `method 8` (`DEFLATE` via `DecompressionStream('deflate-raw')`), max `25 MB`, clean localized failure if corrupt/encrypted.
2. **`parseKmlDocument(xmlText, assets?)`:** Parses XML via `DOMParser` (`text/xml`), extracting `<Polygon>` (`outerBoundaryIs` + optional `innerBoundaryIs`), `<LineString>`, `<Point>`, and `<GroundOverlay>` (`<LatLonBox>` + optional `<rotation>`).
3. **Tangent-Plane Geodesic Projection & OBB:**
   - Mean latitude $\phi_0$; $M_{\text{lat}} = 111132.92 - 559.82\cos(2\phi_0) + 1.175\cos(4\phi_0)$, $P_{\text{lon}} = 111320 \cos(\phi_0)$.
   - Computes Shoelace area (`sq ft`), area-weighted centroid, perimeter, and edge-aligned rotating-calipers minimum OBB (`obbWidthFt`, `obbHeightFt`).
   - Canvas-bakes any non-zero `<GroundOverlay>` `<rotation>` onto a north-up canvas aligned cleanly inside `[0, 1]` bounds; pads non-overlay plots by `8%`.
4. **`zoneAreas(boundary, holes, center, aspect)`:** Clips `(boundary - holes)` against all 16 directional sectors using Sutherland–Hodgman clipping (`sum === areaSqFt`). Classifies bands `< 3.5%` (`low`), `3.5–9.0%` (`balanced`), `> 9.0%` (`high`).
5. **`suggestCornersFromPolygon(boundary, holes)`:** Aligns a length-weighted **dominant wall-orientation frame** (`atan2` folded mod `90°`, snapped to cardinal axes) around `(boundary - holes)` so a single corner cut/chamfer cannot skew the axes by `45°`. Partitions that bounding frame into a `3×3` grid `{ NW, N, NE / W, C, E / SW, S, SE }` and computes mutually exclusive corner classifications:
   - **`cut`:** `cornerFill < 0.65` AND both adjacent edge-mid cells `>= 0.75`.
   - **`extension`:** `cornerFill >= 0.75` AND one whole flanking wing is recessed (`(adjEdgeMid1 < 0.45 && siblingCorner1 < 0.45)` OR `(adjEdgeMid2 < 0.45 && siblingCorner2 < 0.45)` while the other adjacent edge-mid cell `>= 0.75`), never firing on a corner whose sibling was classified `cut`.
   - **`westCut` (Industrial):** `westMidFill < 0.75` AND `NW >= 0.85 && SW >= 0.85`.
6. **`exportKml(property, checks, radiusM)`:**
   - For `plan === 'geo' && geo.frameWidthFt > 0`: unprojects polygon, centroid (`Property.center`), rays, and placements directly via `(frameWidthFt, frameHeightFt)` around `geo.geoOrigin`.
   - For `'local'` / `'blank'` / `'illustration'` with `(geo.lat, geo.lon)`: centers KML True-North `16`-zone / `32`-entrance overlay at `(geo.lat, geo.lon)` at `radiusM` (`10–1000 m`), and places every located room pin radially along `check.bearing` inside `radiusM`.

---

### 5.3 Site Tests Engine & Rules (`src/core/siteTests.ts`, `src/data/siteTests.ts`)

Deterministic bilingual `evaluateSiteTests(tests, lang)` verdicts mapped directly into `Recommendations`:
- **`soilFill`:** `overflow` → `match`; `equal` → `mixed`; `less` → `review`.
- **`waterRetention`:** `full` → `match`; `partial` → `mixed`; `empty` → `review`.
- **`waterSpin`:** `cw` → `match`; `still` → `mixed`; `ccw` → `review`.
- **`smell`:** `pleasant` → `match`; `neutral` → `unknown`; `foul` → `review`.
- **`excavationFinds`:** `clear` → `match`; `bricks | charcoal | bones | anthill` → `review` (*Shalya impurity*).
- **`lampTest`:** `steady_ne | burns_well` → `match`; `extinguishes` → `review`.
- **`prishthaBhumi` (`7 Types of Bhumi` deck):** `kurma` → `match`; `gaja` → `mixed` (*redirect SE slope toward NE*); `daitya | naga` → `review` (*SW/business loss risk*).
- **`soilClass`:** `brahmin_white | kshatriya_red | vaishya_yellow` → `match`; `shudra_black` → `mixed`; `marshy_saline | rocky_uneven` → `review`.
- **`dowsingStatus` / `stressSigns`:** `strong` OR `stressSigns >= 3` → `review`; `mild` OR `stressSigns` in `1..2` → `mixed`; `clear` & `0` signs → `match`.
- **`vithiShoola`:** `N_NE | E_NE | S_SE | W_NW` → `match`; `N_NW | E_SE | S_SW | W_SW` → `review`.
- **`basement`:** `N_E_NE` → `match`; `whole | partial_other` → `mixed`; `S_W_SW` → `review`.
- **`surroundings`:** Each flagged environmental item (`tall_N_E`, `temple_shadow`, `above_bank`, `dead_end`, `power_pylon`, `thorny_trees`) emits a specific `review` Advice card grounded in *Existing Vastu* rules.
- **`readiness`:** Only `'issue'` values emit `review` cards; `'ok'` shows green summary checkmarks inside `Site Tests`.
- **Bhoomi Vibhajan 4-Ring Pad Table (`bhoomiRings`):** Static visual & explanatory reference table (*Pishaach Bhoomi* outer buffer, *Manushya Bhoomi* rooms/walls, *Dev Bhoomi* walkways/openness, *Brahma Bhoomi* unobstructed center).

---

### 5.4 Complete Remedies Logic & Data Specification (`src/data/remedies.ts`, `src/core/remedies.ts`)

1. **Activity Primary Element Mapping (`roomElements` for Balancing):**
   - `puja`: `'water'`, `kitchen`: `'fire'`, `bedroom`: `'earth'`, `study`: `'space'`, `dining`: `'air'`, `hall`: `'air'`, `drawing`: `'air'`, `guest`: `'space'`, `store`: `'earth'`.
   - Special disposal role: `toilet` always uses **Zone Metal Strip + `Toilet Oil`** (never amplified).
   - Industrial rooms (`isIndustrial(use)`): use factory zone corrections (`zoneRemedies[zone.code]`: metal strip, supportive color, objects + `EMF/Universal/Stopper` oil as applicable; `temple` recommends `W` primary / `NE` secondary).
2. **Complete 5-Element Cycle Math across ALL 10 Pairs (`[water, air, fire, earth, space]`):**
   - Index `0=water`, `1=air`, `2=fire`, `3=earth`, `4=space` (`elements` in `src/data/vastu.ts` — strictly using `water | air | fire | earth | space`, never introducing extraneous elements).
   - Destruction/Control pairs (`dist === 2 || dist === 3`): solved via the unique intervening **Creation Cycle bridge element**:
     - `water ↔ fire` → **`air`** (`Green` / `Stainless steel`)
     - `fire ↔ space` → **`earth`** (`Yellow` / `Copper`)
     - `space ↔ air` → **`water`** (`Blue` / `Aluminium`)
     - `air ↔ earth` → **`fire`** (`Red` / `Brass`)
     - `earth ↔ water` → **`space`** (`White` / `Iron`)
   - Adjacent or same-element pairs (`dist <= 1`) when rated `review`/`mixed`: apply the **zone's own metal strip (`zone.metal`), `supportiveColor`, and avoid `antiColor`** (`Water: +Green / -Yellow`, `Air: +Red / -White`, `Fire: +Yellow / -Blue`, `Earth: +White / -Green`, `Space: +Blue / -Red` per the verified `Element` sheet).
3. **Complete Verified Tables Encoded Cleanly in `src/data/remedies.ts`:**
   - **16 `zoneRemedies` (`N..NNW`):** `metal`, `zoneColor`, `supportiveColor`, `antiColor`, `objects` (from `Zone` worksheet across all 16 zones, keeping `WSW` education symbols clear), `cutAction` (zone directional oil + zone supportive color/element nourishment + Swastik enhancement cue), `extensionAction` (zone metal strip boundary balance + anti-color avoidance).
   - **45 `devtaRemedies` (`E1..N8`, `AP..RA`, `BH..MI`, `BR`):** Clean bilingual summary of `symbol`, `metal`, `color`, plus optional `ratna?`, `offering?`, `treatment?` mapped faithfully from the practitioner's `Devta` & `Entrance` sheets (omitting blank cells cleanly rather than inventing values!).
   - **`10` `oilRemedies`:** `wrong_kitchen_zone` (`Stopper Oil` under burner + target-zone directional oil at door), `ne_kitchen` (`Universal Oil`), `brahmasthan_kitchen` (`Center Oil` + `Universal Oil`), `kitchen_sink` (`Toilet Oil`), `toilet_wrong_zone` (`Toilet Oil` + zone metal strip), `septic_tank` (`Toilet Oil` inlet + `Universal Oil` outlet), `water_tank` (`Universal Oil` facing Brahmasthan), `emf_appliances` (`EMF Oil`), `plot_cut_extension` (zone-matched directional oil across the 8 directions), `entrance_wrong_zone` (entrance sector directional oil + preferred threshold alignment cue).
   - **`6` `topicGuides`:** `mirrors`, `curtains`, `symbols` (including *Swastik* variants & *Mandne* directional rules), `mandir_yantra`, `mercury` (*Parada* cavity sealing checklist), `flags_usara`.
4. **Complete Rule Wiring & Trigger Boundaries (`remediesForProperty(property, checks, siteAdvice, lang)`):**
   - **Room placements (`review` / `mixed`):** Trigger element bridge/metal strip + zone objects + matching oil rule (`kitchen` in `NE` emits **`ne_kitchen` (`Universal Oil` ONLY — never *Stopper Oil*) + `Air` bridge**; `kitchen` in other non-preferred zones emits `wrong_kitchen_zone` + element bridge + sink note; `kitchen` placed at `center` (`bearing === null && at !== null`) emits **`brahmasthan_kitchen`**; `toilet` emits **`toilet_wrong_zone`** + zone metal strip).
   - **Doors & Gates:** `rooms[0]` (`Main entrance`) rated `review` / `mixed` emits `entrance_wrong_zone` oil + `devtaRemedies[entry.code]` symbol/metal/color cue + `zoneRemedies[zone.code]`. In Industrial mode, `review` `site.gate` spans and `review` doors (`rawDoor`, `inward`, `dispatch`) emit `entrance_wrong_zone` + `zoneRemedies[zone.code]` metal/color guidance.
   - **Direct `site.fields` Devta triggers (including `site.ts` `'unknown'` cells):** Without altering `siteAdvice()`'s `'unknown'` status, `remediesForProperty()` emits cards for:
     - `BR: 'kitchen'` → `brahmasthan_kitchen` (`Center Oil` + `Universal Oil`)
     - `BR: 'pit'` in Residential → Brahmasthan open-core/leveling cue
     - Any field marked `'tank'` → `water_tank` (`Universal Oil`); `'sewer'` → `septic_tank` (`Toilet Oil` + `Universal Oil`)
     - Recorded `'review'`, `'mixed'`, or obstructed (`toilet`/`pillar`/`wall`) Devta fields (`E1..N8`, `AP..RA`, `BH..MI`, `BR`) → matching `devtaRemedies[id]` card.
   - **Recorded Corners & `westCut`:** Emit `zoneRemedies[cornerZone]` + `oilRemedies.plot_cut_extension` for `NE`, `NW`, `SW`, `SE`, and `westCut`.
   - **Explicit `SiteTests` triggers:**
     - `vithiShoola` (`review`) → Mirrors/convex reflector & boundary shielding (`mirrors` + threshold symbol cues).
     - `dowsingStatus` (`mild | strong`) or `stressSigns.length >= 1` → Geopathic & EMF Mitigation (`EMF Oil` if `emf_nearby` + Lime/Cork/Salt/Copper Pyramid/Muscovite/Nandavarta notes).
     - `basement` (`S_W_SW` / `mixed`) → Heavy-Zone Basement Balancing (weight, brightness, dampness/metal cues).
     - `soilFill === 'less'`, `waterRetention === 'empty'`, `waterSpin === 'ccw'`, `smell === 'foul'`, `excavationFinds` (`review`), `lampTest === 'extinguishes'` → Site Purification & Shalya Clearing (*Shalya* removal, organic/Sarvaushadhi wash before foundation).
     - `prishthaBhumi === 'gaja'` → Redirect `SE` slope toward `NE`; `prishthaBhumi === 'daitya' | 'naga'` → NE drainage slope diversion & SW leveling/protection card.
     - `surroundings` (`dead_end`) → Ashtamangal / street-continuation visual reference.
   - Every card explicitly carries `"Non-structural traditional reference"` (`गैर-संरचनात्मक पारंपरिक संदर्भ`).

---

## 6. UI, Accessibility & A4 Print Integration

- **`src/presentation/EarthTools.tsx`:** `.kml`/`.kmz` import dialog (multi-polygon selector, rotated raster canvas normalization, `<Point>` confirmation checklist with replace/append choice) + `Export KML` dialog (decimal `lat, lon` or GeoNames quick-fill + `radiusM` `10–1000 m`).
- **`src/presentation/ZoneBars.tsx`:** Responsive 16-zone area bar table (`Plot & Site`) + optional A4 Print summary.
- **`src/presentation/SiteTestsView.tsx` & `RemediesView.tsx`:** Accessible cards, `>= 44×44 px` mobile controls, clean `Recommendations` `Show remedies` / `Hide remedies` toggle.
- **`src/presentation/VastuDial.tsx`:** Draws `geo.boundary` & `holes` for `plan === 'geo'` alongside dashed 16-zone rays and overlays.
- **`src/presentation/print.css`:** Scoped `main .vastu ...` rules supporting A4 color + high-contrast grayscale borders across Zone Bars, Site Tests, and Remedies.

---

## 7. Verification Strategy

- **`tests/kml.test.ts`:** Synthetic rectangular, rotated (`22°`), concave (`L`), and courtyard-hole KML polygons; `sum(zone.areaSqFt) === areaSqFt`; OBB rectangularity `>= 0.96`; `frontageDeg` polyline reversal invariance; `.kmz` (`STORE`/`DEFLATE`) extraction & rotated overlay `[0..1]` bounds; `exportKml` `(lon,lat,0)` round-trip & `'local'` rotation; oversized (`> 10,000 ft`) / irregular plots skipping `Property.size`.
- **`tests/siteTests.test.ts` & `tests/remedies.test.ts`:** All `SiteTests` & tri-state readiness verdicts; all `10` element pairs (`Water→Air→Fire→Earth→Space`); all `16` zones & `45` Devtas completeness without missing keys; `SiteTests` → `Remedies` triggers; legacy `jyoti.properties.v1` compatibility.
- **Responsive & Print Checks:** `360px`, `390px`, `768px`, `1440px` (`0px` overflow, `>= 44×44 px` touch targets) + Chrome A4 color & grayscale PDF visual verification.

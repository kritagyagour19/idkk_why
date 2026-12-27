# Residential and industrial Vastu

## During a consultation

1. Open **Vastu**. The sample apartment uses fictional details. Choose **Upload plan** to start from an image, or **New property** to start with a name. A client label is optional. Birth details are unnecessary.
2. Use a straight, flat plan in JPG, PNG or WebP. **Set centre** lets you mark the actual centre of the home. The starting point is the image midpoint, which can include margins. **Set north** lets you tap along the north arrow from that centre. The degree button also accepts north clockwise from the top of the image and centre coordinates as percentages. Up is 0°, right is 90°.
3. Select **Main entrance** and tap the middle of the doorway. Choose **Add room**, select its use, and tap the centre of the room. The expand button opens a larger view with zoom, scrolling and point selection. A point at the centre has no direction.
4. For a manual measurement, select the room and **Edit bearing**. Measure clockwise from north at the centre of the home towards the selected location. The direction the door faces can differ from its position. Selecting a sector fills in its midpoint. A tap on the compass outside the image also sets a manual bearing.
5. Recalibration updates points on the image. Manual bearings stay fixed and appear on a common radius for reference. They do not measure distance. **Vastu reference** lets you inspect every sector for a particular use without changing the property.
6. Optionally add rectangular dimensions in feet and whole inches. Edit the property to record consultation notes. **Print** includes every placement, the displayed plan, dimensions and notes in the active language.

## Storage

**Save** keeps the property label, client label, placements, alignment, dimensions, observations, property use, gate span, slope and notes in unencrypted local storage on this browser. The property book is independent of saved birth records. Anyone with access to the same browser profile can read it. Delete saved properties through **Properties**. Deleting a saved copy leaves the open review in memory until you change properties or reload.

Images stay in memory. They are never uploaded or written to local storage. Room analysis uses embedded English and Hindi OCR models and local canvas processing. It does not submit plans to a service. Save includes only room uses, confirmed points and room outlines. When reopening a review, reattach the same image with the same crop and orientation to restore the overlay. An aspect ratio check catches some mismatches, but cannot verify image identity. Attaching a different plan or removing a plan preserves the measured bearings and clears the old point coordinates. Recheck the centre and north after changing images.

## Calculation conventions

- Project each point relative to the selected centre, scaling the horizontal distance by image width divided by height. Compute the clockwise angle from the upward axis, subtract the page angle of north and wrap into [0°, 360°). Bearings use points supplied by the practitioner. The app does not detect rooms, building outlines, magnetic declination or north automatically.
- The inner ring divides the circle into sixteen 22.5° zones. North runs from 348.75° through zero up to 11.25°. The outer ring has 32 equal 11.25° entrance sectors. E1 starts at 45°, S1 at 135°, W1 at 225° and N1 at 315°. This follows the equal-division lesson where individual workbook endpoints overlap or leave gaps. Each sector includes its start and excludes its end. A boundary warning identifies the neighbouring sector. Classifications use unrounded bearings.
- The room table has nine activities. Missing rules remain unlisted, including the NNW activity cells. The northeast kitchen and toilet have conflicting guidance. Ambiguous combined drawing room and storage labels in NNE and NE require review. The reference offers alternatives only where the notes explicitly agree.
- The entrance lesson favours E3, E4, E5, S3, S4, W3, W4, W5, N3, N4, N5 and N8. E5 and S3 conflict with the entrance worksheet and display as mixed. Other sectors invite review. The Devta names and themes are traditional associations.
- Element membership follows the listed zones. The timing lesson supplies the SE and SSE themes where the summary sheet reverses them. Traditional time periods start at midnight in north and advance by 90 minutes per zone. These are symbolic times, independent of sunrise and time zone.
- For a rectangle, Aaya is the remainder of the square-foot area divided by eight. Vyaya is the remainder of three times that area divided by eight. The calculation uses whole square inches internally. Compare zero as zero. The direction table uses E, SE, S, SW, W, NW, N, NE for 1 through 8, mapping zero to 8 only for that lookup. No direction is inferred from a fractional remainder. The small-measure alternative using different units is outside this calculation.

## Additional checks

1. **45 Devtas** displays the 81-pada diagram with north up. Select a field by its position or name. Compare the related sectors and marked points against the plan, then record one or more observations per field. Remove an observation with its × button. Free space is exclusive, and a single field cannot be both cut and extended. A bearing gives direction but cannot establish depth. The eight inner fields near the corners have themes and sector links only. The centre and four inner cardinal fields include a free-space check. The outer fields use selected worksheet examples and exclusions. Unlisted observations remain unrated. A dot indicates a recorded observation.
2. **Plot** takes the surveyed base shape separately from room dimensions. Choose the longer axis for rectangles. For a trapezoid, identify the side and the direction of its outward slope. Record each corner as intact, cut or extended. An unchecked northeast corner leaves the Gaumukhi check open. The residential and industrial lessons treat northeast extensions differently. The sketch shows recorded changes on squares and rectangles. Other outlines show only the base shape. Sketches are schematic and independent of uploaded images.
3. **Industrial** switches the current property to factory rules. **Layout → Add room** now offers thirteen industrial uses. Existing points keep their coordinates. Use **Edit bearing** to change their use when needed. Select every sector occupied by a single gate and use the layout to check its midpoint. A midpoint by itself cannot establish gate width. S3 + S4 and the two conditional west spans require a manual proportion check. Moderate grades are flagged for discussion. Record the slope from high to low. Record an industrial west-side cut in Plot and a centre pit under Brahma in 45 Devtas. For accounts, director, staff and conference rooms, answer the optional questions under Add room or Edit bearing. These observations are checked separately from the room position.
4. **Upload plan** starts a local wall scan and reads English and Hindi labels. Open **Review detected rooms** to accept, change or skip each suggestion. You can also confirm a midpoint based on the detected room bounds. It recalculates every point on the image, so recheck north and entrance before printing. The uploaded plan remains in memory. Only accepted room names, points and boundaries enter a saved property. Low contrast, heavy furniture, open doorway gaps and unusual boundaries can confuse the scan. Always check the image and correct each room manually.
5. **Colour overlay** switches between placement results, activity-specific zone colours, the five element colours from the Element worksheet and off. Element colours use the sheet's first listed colour. The overlay follows saved room outlines. A point-based result remains available when no boundary was detected.
6. **Recommendations** lists observations for review first, followed by mixed, unlisted and preferred entries. This order is a presentation choice. The app assigns no overall score. Confirm measurements after changing the plan, centre or north. Corner, gate and field observations are entered manually and stay fixed. Save and reopen through **Properties**. Print in the selected language.

## Google Earth Pro integration (`.kml` / `.kmz`)

- **Import `.kml` / `.kmz` (browser-local):** Unzip `.kmz` archives directly in the browser via ZIP Central Directory parsing and Web `DecompressionStream('deflate-raw')` (zero external API keys or uploads). Rotated `<GroundOverlay>` images are baked onto an offscreen canvas aligned north-up.
- **WGS84 projection & metrics:** Project coordinates on a local WGS84 tangent plane around the bounding-box centroid in feet, subtracting `<innerBoundaryIs>` courtyard holes from area (`areaSqFt`) and centroid. Minimum-area Oriented Bounding Box (`obbWidthFt`, `obbHeightFt`) automatically fills rectangular `size` only when rectangularity `>= 0.90` and both sides are `<= 10,000 ft`.
- **Concave shapes & corners:** Flags concave L/C/U polygons whose geometric centroid falls outside the solid boundary so the practitioner can adjust **Set centre** manually. A `3×3` normalized grid suggests advisory corner `Cut` / `Extension` / `West cut` states only when applied explicitly.
- **16-Zone Area Bar (`Bhoomi Vibhajan`):** Clips outer polygon minus holes into the 16 equal `22.5°` compass wedges (`Sutherland–Hodgman`), highlighting balanced zones (`4.5%–8.5%`) vs low (`< 4.5%`) or extended (`> 8.5%`) zones. Disabled in print unless **"Include chart in print"** is checked.
- **Export KML Chakra:** Generates a KML 2.2 overlay containing the plot boundary, Brahmasthan center, 16 zone rays + labels, and mapped room placemarks.

## Site tests (`Plot & Site`)

1. **Bhumi Pariksha:** Evaluates soil pit fill (`overflow`, `equal`, `less`), overnight water retention, water vortex rotation (`CW`, `still`, `CCW`), soil aroma, multi-select excavation finds (`clear`, `bricks`, `charcoal`, `bones`, `anthill`), and four-wick lamp stability.
2. **7 Types of Bhumi & Bhoomi Vibhajan:** Records **Prishtha Bhumi** terrain slopes (`Kurma`, `Gaja`, `Daitya`, `Naga`), six traditional soil classifications, and summarizes the four concentric mandala rings (**Brahmasthan**, **Daivik**, **Manushya**, **Paisach**).
3. **Geopathic Stress, Vithi Shoola & Basement:** Records dowsing L-rod findings, six observed stress indicators, nine road T-junction (`Vithi Shoola`) vectors distinguishing Shubh vs Ashubh hits, basement extents (`N/E/NE` vs `S/W/SW`), six external surrounding obstacles, and a five-item **Site Readiness** tri-state checklist.

## Non-structural Vastu remedies (`Remedies` & `Recommendations`)

- **5-Element cycle bridge logic:** Computes directional clashes across all `10` element pairs (`Water → Air → Fire → Earth → Space → Water`) and prescribes the mediating color, metal strip, and placement strategy instead of structural demolition.
- **Zone, Devta & Essential Oil rules:** Covers all `16` zone profiles, all `45` Devta non-structural offerings (*Dhatu*, *Ratna*, *Vanaspati*, *Samagri*, *Symbol*), and **10 Essential Oils** (assigning **Universal Oil** beside burners in `NE/Center` kitchens and outside defective toilets, **Stopper Oil** for non-NE wrong kitchens/gates, **Toilet Oil**, **Opener + Booster** virtual entry triangles, **EMF Oil**, and **Bhumi Shuddhi Water**).
- **Topic guides & safety:** Includes bilingual guides for **Mirrors**, **Curtains**, **Swastik/Mandne**, **Mandir & Yantra (`0°` North alignment)**, **Vastu Flags (`1 : 1.5`) & Usara**, and **Parad/Mercury** rules (explicitly warning against toxic bare liquid mercury and groundwater proximity).
- **Print integration:** **Recommendations** includes a **Show remedies / Hide remedies** toggle to print either a concise defect report or include applied non-structural remedy cards cleanly across A4 portrait color and grayscale pages.

## Lesson references

- The 81-pada figure comes from *12 Zones And Timing*, page 1. Field themes and examples draw on *45 Devta Pad* and the Devta and Entrance sheets. The two-letter keys in the inner grid are display abbreviations.
- *Shape of Plot*, pages 2–15, covers the outlines and corner comparisons.
- *Industrial Vastu*, pages 3–5, 12–14, 16–17, 20–28, 31 and 42, supplies slopes, gate ranges, work areas, corners and the rectangular plot preference.

Use these traditional associations for discussion. They do not predict outcomes or assess construction safety. Consult qualified professionals for engineering, safety and structural decisions.

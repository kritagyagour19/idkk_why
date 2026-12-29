import zlib from 'node:zlib'
import { describe, expect, it } from 'vitest'
import {
  buildGeoPlot,
  exportKml,
  geoBoundarySvgPath,
  googleEarthWebUrl,
  googleMapsUrl,
  parseEarthDocument,
  parseGeoJson,
  parseGeoLocation,
  parseKml,
  projectLatLonToFrame,
  sampleEarthPlotKml,
  suggestCornersFromPolygon,
  unzipKmz,
  zoneAreas,
} from '../src/core/kml'
import { inspect, newProperty } from '../src/core/vastu'

const LAT0 = 26.9124
const LON0 = 75.7873
const M_LAT = 111132.92 - 559.82 * Math.cos(2 * ((LAT0 * Math.PI) / 180)) + 1.175 * Math.cos(4 * ((LAT0 * Math.PI) / 180))
const M_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)
const FT_TO_M = 0.3048

function feetToLatLon(eastFt: number, northFt: number): [number, number] {
  const lat = LAT0 + (northFt * FT_TO_M) / M_LAT
  const lon = LON0 + (eastFt * FT_TO_M) / M_LON
  return [lon, lat]
}

function coordsText(ptsFt: [number, number][]) {
  return ptsFt
    .map(([e, n]) => {
      const [lon, lat] = feetToLatLon(e, n)
      return `${lon.toFixed(8)},${lat.toFixed(8)},0`
    })
    .join(' ')
}

function buildZip(entries: { name: string; data: Uint8Array; deflate?: boolean }[]): ArrayBuffer {
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBytes = new TextEncoder().encode(entry.name)
    const compressed = entry.deflate ? new Uint8Array(zlib.deflateRawSync(entry.data)) : entry.data
    const method = entry.deflate ? 8 : 0

    const lfh = new ArrayBuffer(30 + nameBytes.length)
    const lv = new DataView(lfh)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(8, method, true)
    lv.setUint32(18, compressed.length, true)
    lv.setUint32(22, entry.data.length, true)
    lv.setUint16(26, nameBytes.length, true)
    new Uint8Array(lfh, 30).set(nameBytes)

    localParts.push(new Uint8Array(lfh), compressed)

    const cd = new ArrayBuffer(46 + nameBytes.length)
    const cv = new DataView(cd)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(10, method, true)
    cv.setUint32(20, compressed.length, true)
    cv.setUint32(24, entry.data.length, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint32(42, offset, true)
    new Uint8Array(cd, 46).set(nameBytes)
    centralParts.push(new Uint8Array(cd))

    offset += 30 + nameBytes.length + compressed.length
  }

  const cdSize = centralParts.reduce((s, b) => s + b.length, 0)
  const eocd = new ArrayBuffer(22)
  const ev = new DataView(eocd)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, cdSize, true)
  ev.setUint32(16, offset, true)

  const out = new Uint8Array(offset + cdSize + 22)
  let p = 0
  for (const part of [...localParts, ...centralParts, new Uint8Array(eocd)]) {
    out.set(part, p)
    p += part.length
  }
  return out.buffer
}

describe('Task 2: Google Earth Pro KML / KMZ parser, clipper and exporter', () => {
  it('parses rectangular and 22-degree rotated rectangular KML polygons with OBB accuracy', () => {
    const rectKml = `<?xml version="1.0" encoding="UTF-8"?>
      <kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Rect Plot</name>
        <Placemark><name>Boundary</name><Polygon><outerBoundaryIs><LinearRing>
          <coordinates>${coordsText([
            [-50, -30],
            [50, -30],
            [50, 30],
            [-50, 30],
            [-50, -30],
          ])}</coordinates>
        </LinearRing></outerBoundaryIs></Polygon></Placemark>
      </Document></kml>`
    const parsed = parseKml(rectKml)
    const built = buildGeoPlot(parsed)
    expect(built.geo.areaSqFt).toBeGreaterThan(5985)
    expect(built.geo.areaSqFt).toBeLessThan(6015)
    expect(built.geo.obbWidthFt).toBeGreaterThan(99)
    expect(built.geo.obbHeightFt).toBeGreaterThan(59)
    expect(built.geo.geoOrigin.x).toBeCloseTo(0.5, 2)
    expect(built.geo.geoOrigin.y).toBeCloseTo(0.5, 2)
    expect(built.autoSize).toEqual({ length: 100 * 12, width: 60 * 12 })

    // Rotate same 100x60 rectangle by 22 degrees clockwise
    const rad = (22 * Math.PI) / 180
    const rotPts: [number, number][] = (
      [
        [-50, -30],
        [50, -30],
        [50, 30],
        [-50, 30],
      ] as [number, number][]
    ).map(([x, y]) => [x * Math.cos(rad) + y * Math.sin(rad), -x * Math.sin(rad) + y * Math.cos(rad)])
    const rotKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      ...rotPts,
      rotPts[0],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    const rotBuilt = buildGeoPlot(parseKml(rotKml))
    expect(rotBuilt.geo.areaSqFt).toBeGreaterThan(5985)
    expect(rotBuilt.geo.areaSqFt).toBeLessThan(6015)
    expect(rotBuilt.autoSize).toBeDefined()
    expect(rotBuilt.autoSize!.length).toBeGreaterThan(1180)
    expect(rotBuilt.autoSize!.width).toBeGreaterThan(700)
  })

  it('subtracts courtyard holes and clips 16-zone area sum cleanly to total polygon area', () => {
    const holeKml = `<kml><Document><Placemark><Polygon>
      <outerBoundaryIs><LinearRing><coordinates>${coordsText([
        [-50, -50],
        [50, -50],
        [50, 50],
        [-50, 50],
        [-50, -50],
      ])}</coordinates></LinearRing></outerBoundaryIs>
      <innerBoundaryIs><LinearRing><coordinates>${coordsText([
        [-20, -20],
        [20, -20],
        [20, 20],
        [-20, 20],
        [-20, -20],
      ])}</coordinates></LinearRing></innerBoundaryIs>
    </Polygon></Placemark></Document></kml>`

    const built = buildGeoPlot(parseKml(holeKml))
    expect(built.geo.areaSqFt).toBeGreaterThan(8380)
    expect(built.geo.areaSqFt).toBeLessThan(8420)

    const bars = zoneAreas(
      built.geo.boundary!,
      built.geo.holes ?? [],
      built.geo.geoOrigin,
      built.aspect,
      built.geo.frameWidthFt,
      built.geo.frameHeightFt,
    )
    expect(bars).toHaveLength(16)
    const sumArea = bars.reduce((s, b) => s + b.areaSqFt, 0)
    const sumPct = bars.reduce((s, b) => s + b.percent, 0)
    expect(Math.abs(sumArea - built.geo.areaSqFt!)).toBeLessThan(10)
    expect(sumPct).toBeCloseTo(100, 1)
  })

  it('flags concave centroid outside boundary and computes mutually exclusive corner suggestions', () => {
    // Deep C-shape facing East so centroid falls outside hollow interior
    const concaveKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      [-50, -50],
      [50, -50],
      [50, -30],
      [-25, -30],
      [-25, 30],
      [50, 30],
      [50, 50],
      [-50, 50],
      [-50, -50],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    const concave = buildGeoPlot(parseKml(concaveKml))
    expect(concave.centroidOutside).toBe(true)

    // Canonical NE cut (notch top-right) -> ONLY NE: 'cut', no NW/SE extension false positives
    const neCutKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      [-50, -50],
      [50, -50],
      [50, 10],
      [10, 10],
      [10, 50],
      [-50, 50],
      [-50, -50],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    const neCut = buildGeoPlot(parseKml(neCutKml))
    const cutSuggest = suggestCornersFromPolygon(
      neCut.geo.boundary!,
      [],
      neCut.geo.frameWidthFt,
      neCut.geo.frameHeightFt,
    )
    expect(cutSuggest.corners).toEqual({ NE: 'cut' })
    expect(cutSuggest.westCut).toBe(false)

    // Canonical NE extension wing protruding North (NW=0..50x0..20? No, main square [-50..50,-50..20] + NE wing [10..50,20..60])
    const neExtKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      [-50, -50],
      [50, -50],
      [50, 60],
      [10, 60],
      [10, 20],
      [-50, 20],
      [-50, -50],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    const neExt = buildGeoPlot(parseKml(neExtKml))
    const extSuggest = suggestCornersFromPolygon(
      neExt.geo.boundary!,
      [],
      neExt.geo.frameWidthFt,
      neExt.geo.frameHeightFt,
    )
    expect(extSuggest.corners).toEqual({ NE: 'extension' })
  })

  it('computes vertex-order invariant LineString frontage azimuth and omits oversized Property.size', () => {
    const lineFwd = `<kml><Document>
      <Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
        [-50, -50],
        [50, -50],
        [50, 50],
        [-50, 50],
        [-50, -50],
      ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>
      <Placemark><LineString><coordinates>${coordsText([
        [-60, 65],
        [60, 65],
      ])}</coordinates></LineString></Placemark>
    </kml></Document>`
    const lineRev = lineFwd.replace(
      coordsText([
        [-60, 65],
        [60, 65],
      ]),
      coordsText([
        [60, 65],
        [-60, 65],
      ]),
    )
    const f = buildGeoPlot(parseKml(lineFwd))
    const r = buildGeoPlot(parseKml(lineRev))
    expect(f.geo.frontageDeg).toBeCloseTo(0, 0)
    expect(r.geo.frontageDeg).toBeCloseTo(f.geo.frontageDeg!, 3)

    // Oversized 11,000 ft plot must NOT emit autoSize (>10,000 ft aaya cap)
    const hugeKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      [-5500, -500],
      [5500, -500],
      [5500, 500],
      [-5500, 500],
      [-5500, -500],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    const huge = buildGeoPlot(parseKml(hugeKml))
    expect(huge.autoSize).toBeUndefined()
    expect(huge.geo.areaSqFt).toBeGreaterThan(10900000)
  })

  it('extracts STORE and DEFLATE KMZ archives and handles GroundOverlay + Point pins + Export KML', async () => {
    const kml = `<kml><Document><name>Demo Site</name>
      <GroundOverlay><Icon><href>files/sat.png</href></Icon>
        <LatLonBox><north>${feetToLatLon(0, 40)[1]}</north><south>${feetToLatLon(0, -40)[1]}</south><east>${feetToLatLon(40, 0)[0]}</east><west>${feetToLatLon(-40, 0)[0]}</west><rotation>15</rotation></LatLonBox>
      </GroundOverlay>
      <Placemark><name>Kitchen</name><Point><coordinates>${coordsText([[20, -20]])}</coordinates></Point></Placemark>
    </Document></kml>`
    const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
    const kmzBuf = buildZip([
      { name: 'doc.kml', data: new TextEncoder().encode(kml), deflate: true },
      { name: 'files/sat.png', data: fakePng, deflate: false },
    ])

    const unzipped = await unzipKmz(kmzBuf)
    expect(unzipped.kmlText).toContain('Demo Site')
    expect(unzipped.images.get('files/sat.png')).toEqual(fakePng)

    const parsed = parseKml(unzipped.kmlText)
    expect(parsed.overlay?.rotation).toBe(15)
    expect(parsed.points).toHaveLength(1)

    const built = buildGeoPlot(parsed)
    const pt = projectLatLonToFrame(parsed.points[0].lat, parsed.points[0].lon, built.geo)
    expect(pt.x).toBeGreaterThanOrEqual(0)
    expect(pt.x).toBeLessThanOrEqual(1)

    // Export KML on geo plan and rotated local plan
    const prop = {
      ...newProperty('Test KML Export', 'Client'),
      plan: 'geo' as const,
      geo: built.geo,
      rooms: [
        { use: 'entrance' as const, name: 'Main Gate', at: { x: 0.9, y: 0.5 } },
        { use: 'kitchen' as const, name: '', at: pt },
      ],
    }
    const xml = exportKml(prop, inspect(prop), { radiusM: 50 })
    expect(xml).toContain('<kml')
    expect(xml).toContain('Main Gate')
    expect(xml).toContain(`${built.geo.lon.toFixed(6)},${built.geo.lat.toFixed(6)},0`)
    expect(xml).toContain('E1')
    expect(xml).toContain('N8')
    expect(parseKml(xml).points.length).toBeGreaterThanOrEqual(50)

    // Bad ZIP & encrypted ZIP fail cleanly
    await expect(unzipKmz(new Uint8Array([1, 2, 3, 4]).buffer)).rejects.toThrow()
    const encZip = new Uint8Array(kmzBuf)
    const encView = new DataView(encZip.buffer)
    // Flip bit 0 on first CD header general purpose bit flag
    for (let i = 0; i < encZip.length - 10; i++) {
      if (encView.getUint32(i, true) === 0x02014b50) {
        encView.setUint16(i + 8, encView.getUint16(i + 8, true) | 1, true)
        break
      }
    }
    await expect(unzipKmz(encZip.buffer)).rejects.toThrow(/encrypt/i)
  })

  it('handles rotated plot corners, shifted geo center, aligned Polygon+GroundOverlay, and non-geo rotated export', () => {
    // 1. 22-deg rotated pure rectangle must NOT trigger false corner Cut
    const rad = (22 * Math.PI) / 180
    const rot = ([x, y]: [number, number]): [number, number] => [
      x * Math.cos(rad) + y * Math.sin(rad),
      -x * Math.sin(rad) + y * Math.cos(rad),
    ]
    const rectPts = (
      [
        [-50, -30],
        [50, -30],
        [50, 30],
        [-50, 30],
      ] as [number, number][]
    ).map(rot)
    const rotKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      ...rectPts,
      rectPts[0],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    const builtRect = buildGeoPlot(parseKml(rotKml))
    expect(suggestCornersFromPolygon(builtRect.geo.boundary!, [], builtRect.geo.frameWidthFt, builtRect.geo.frameHeightFt).corners).toEqual({})

    // 2. Non-geo local plan rotated north = 90° with room at drawing Top (Page Top -> True West = 270°)
    const localProp = {
      ...newProperty('Local Rotated', 'Client'),
      plan: 'local' as const,
      north: 90,
      aspect: 1,
      center: { x: 0.5, y: 0.5 },
      rooms: [{ use: 'entrance' as const, name: 'West Door', at: { x: 0.5, y: 0.1 } }],
    }
    const localXml = exportKml(localProp, inspect(localProp), {
      anchor: { lat: LAT0, lon: LON0 },
      radiusM: 40,
    })
    const parsedLocal = parseKml(localXml)
    const doorPin = parsedLocal.points.find((p) => p.name === 'West Door')
    expect(doorPin).toBeDefined()
    expect(doorPin!.lon).toBeLessThan(LON0 - 0.0001)
    expect(Math.abs(doorPin!.lat - LAT0)).toBeLessThan(0.00005)

    // 3. Union frame alignment when Polygon + wider GroundOverlay coexist
    const comboKml = `<kml><Document>
      <GroundOverlay><Icon><href>files/sat.png</href></Icon>
        <LatLonBox><north>${feetToLatLon(0, 80)[1]}</north><south>${feetToLatLon(0, -80)[1]}</south><east>${feetToLatLon(80, 0)[0]}</east><west>${feetToLatLon(-80, 0)[0]}</west><rotation>0</rotation></LatLonBox>
      </GroundOverlay>
      <Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
        [-40, -40],
        [40, -40],
        [40, 40],
        [-40, 40],
        [-40, -40],
      ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>
    </Document></kml>`
    const combo = buildGeoPlot(parseKml(comboKml))
    expect(combo.geo.frameWidthFt).toBeGreaterThan(155)
    expect(combo.overlayFrame).toEqual({ x: 0, y: 0, width: 1, height: 1 })
    expect(combo.geo.boundary![0].x).toBeGreaterThan(0.2)

    // 4. Reject degenerate zero-area polygon
    const colinearKml = `<kml><Document><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      [0, 0],
      [10, 0],
      [20, 0],
      [0, 0],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`
    expect(() => buildGeoPlot(parseKml(colinearKml))).toThrow()
  })

  it('parses Google Maps URLs, Google Earth URLs, decimal pairs, and DMS coordinates', () => {
    expect(
      parseGeoLocation(
        'https://www.google.com/maps/place/Test/@26.9000,75.7000,17z/data=!3m1!4b1!4m6!3m5!1s0x0!8m2!3d26.9124!4d75.7873',
      ),
    ).toEqual({ lat: 26.9124, lon: 75.7873 })

    expect(
      parseGeoLocation('https://earth.google.com/web/@28.613939,77.209021,215.4a,420d,35y,0h,0t,0r'),
    ).toEqual({ lat: 28.613939, lon: 77.209021 })

    expect(parseGeoLocation('https://maps.google.com/?q=19.0760,72.8777')).toEqual({
      lat: 19.076,
      lon: 72.8777,
    })

    expect(parseGeoLocation('26.9124, 75.7873')).toEqual({ lat: 26.9124, lon: 75.7873 })
    expect(parseGeoLocation('-33.8688 151.2093')).toEqual({ lat: -33.8688, lon: 151.2093 })

    const dms = parseGeoLocation(`26°54'44.6"N 75°47'14.3"E`)
    expect(dms).not.toBeNull()
    expect(dms!.lat).toBeCloseTo(26.912389, 4)
    expect(dms!.lon).toBeCloseTo(75.787306, 4)

    expect(parseGeoLocation('95.1, 75.7')).toBeNull()
    expect(parseGeoLocation('Jaipur, India')).toBeNull()
  })

  it('parses GeoJSON Polygon/LineString/Point and pasted KML fragments into ParsedKml', () => {
    const [w, s] = feetToLatLon(-30, -20)
    const [e, n] = feetToLatLon(30, 20)
    const [hw1, hs1] = feetToLatLon(-5, -5)
    const [he1, hn1] = feetToLatLon(5, 5)
    const [gx, gy] = feetToLatLon(15, 20)

    const geojson = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: 'GeoJSON Villa' },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [w, s],
                [e, s],
                [e, n],
                [w, n],
                [w, s],
              ],
              [
                [hw1, hs1],
                [he1, hs1],
                [he1, hn1],
                [hw1, hn1],
                [hw1, hs1],
              ],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { name: 'Front Road' },
          geometry: {
            type: 'LineString',
            coordinates: [
              [w, n + 0.0001],
              [e, n + 0.0001],
            ],
          },
        },
        {
          type: 'Feature',
          properties: { name: 'Main Gate' },
          geometry: {
            type: 'Point',
            coordinates: [gx, gy],
          },
        },
      ],
    })

    const parsed = parseGeoJson(geojson)
    expect(parsed.polygons).toHaveLength(1)
    expect(parsed.polygons[0].name).toBe('GeoJSON Villa')
    expect(parsed.polygons[0].holes).toHaveLength(1)
    expect(parsed.lines).toHaveLength(1)
    expect(parsed.points[0].name).toBe('Main Gate')

    const built = buildGeoPlot(parseEarthDocument(geojson))
    expect(built.geo.areaSqFt).toBeGreaterThan(2280)
    expect(built.geo.areaSqFt).toBeLessThan(2320)

    const pastedPlacemark = `<Placemark><name>Copied Plot</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsText([
      [-20, -20],
      [20, -20],
      [20, 20],
      [-20, 20],
      [-20, -20],
    ])}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`
    const parsedFragment = parseEarthDocument(pastedPlacemark)
    expect(parsedFragment.polygons).toHaveLength(1)
    expect(parsedFragment.polygons[0].name).toBe('Copied Plot')
  })

  it('builds a valid sample Earth plot KML, styles exported KML, and formats Earth/Maps/SVG helpers', () => {
    const sample = parseKml(sampleEarthPlotKml())
    expect(sample.polygons.length).toBeGreaterThanOrEqual(1)
    expect(sample.lines.length).toBeGreaterThanOrEqual(1)
    expect(sample.points.length).toBeGreaterThanOrEqual(3)

    const built = buildGeoPlot(sample)
    expect(built.geo.areaSqFt).toBeGreaterThan(2300)
    expect(built.geo.areaSqFt).toBeLessThan(2500)
    expect(built.geo.frontageDeg).toBeDefined()

    const svgPath = geoBoundarySvgPath(built.geo, { x: 0, y: 0, width: 100, height: 100 })
    expect(svgPath).toMatch(/^M[\d.]+\s[\d.]+L/)

    expect(googleEarthWebUrl(26.9124, 75.7873)).toBe(
      'https://earth.google.com/web/@26.912400,75.787300,182a,259d,35y,0h,0t,0r',
    )
    expect(googleMapsUrl(26.9124, 75.7873)).toBe('https://www.google.com/maps/@26.912400,75.787300,19z')

    const prop = { ...newProperty('Styled Chakra', 'Client'), plan: 'geo' as const, geo: built.geo }
    const xml = exportKml(prop, inspect(prop), { radiusM: 35 })
    expect(xml).toContain('<Style id="jyBoundary">')
    expect(xml).toContain('<styleUrl>#jyBoundary</styleUrl>')
    expect(xml).toContain('<styleUrl>#jyBrahma</styleUrl>')
  })
})

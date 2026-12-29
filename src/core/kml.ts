import { activities, entries, zones } from '../data/vastu'
import type {
  Dimensions,
  GeoPlot,
  Inspection,
  Point,
  Property,
} from './vastu'

export type LatLon = { lat: number; lon: number }

export type KmlPolygon = {
  name: string
  outer: LatLon[]
  holes: LatLon[][]
}

export type KmlOverlay = {
  href: string
  north: number
  south: number
  east: number
  west: number
  rotation: number
}

export type ParsedKml = {
  name?: string
  polygons: KmlPolygon[]
  lines: LatLon[][]
  points: { name: string; lat: number; lon: number }[]
  overlay?: KmlOverlay
}

export type ZoneArea = {
  code: string
  areaSqFt: number
  percent: number
  band: 'low' | 'balanced' | 'high'
}

export type CornerSuggestion = {
  corners: Partial<Record<'NW' | 'NE' | 'SW' | 'SE', 'cut' | 'extension'>>
  westCut: boolean
}

const FT_TO_M = 0.3048
const M_TO_FT = 1 / FT_TO_M
const MAX_AUTO_SIZE_FT = 10000
const MAX_KMZ_BYTES = 25 * 1024 * 1024
const MAX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180
}

function metersPerDegLat(latDeg: number): number {
  const phi = degToRad(latDeg)
  return 111132.92 - 559.82 * Math.cos(2 * phi) + 1.175 * Math.cos(4 * phi)
}

function metersPerDegLon(latDeg: number): number {
  return 111320 * Math.cos(degToRad(latDeg))
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('DecompressionStream is unavailable in this environment')
  }
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(compressed)
      controller.close()
    },
  }).pipeThrough(new DecompressionStream('deflate-raw') as ReadableWritablePair<Uint8Array, Uint8Array>)

  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) {
      total += value.byteLength
      if (total > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('KMZ entry exceeds safe uncompressed size limit')
      }
      chunks.push(value)
    }
  }
  const out = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    out.set(chunk, offset)
    offset += chunk.byteLength
  }
  return out
}

export async function unzipKmz(
  bytes: ArrayBuffer,
): Promise<{ kmlText: string; images: Map<string, Uint8Array> }> {
  if (bytes.byteLength > MAX_KMZ_BYTES) {
    throw new Error('KMZ archive exceeds 25 MB limit')
  }
  const buf = new Uint8Array(bytes)
  const view = new DataView(bytes)

  let eocdOffset = -1
  const minOffset = Math.max(0, buf.length - 65557)
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i
      break
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid KMZ archive: central directory not found')
  }

  const entryCount = view.getUint16(eocdOffset + 10, true)
  const cdOffset = view.getUint32(eocdOffset + 16, true)
  if (cdOffset + entryCount * 46 > buf.length) {
    throw new Error('Invalid KMZ archive: truncated central directory')
  }

  const decoder = new TextDecoder('utf-8')
  const files = new Map<string, Uint8Array>()
  let cursor = cdOffset
  let totalUncompressed = 0

  for (let i = 0; i < entryCount; i++) {
    if (cursor + 46 > buf.length || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new Error('Invalid KMZ central directory header')
    }
    const flags = view.getUint16(cursor + 8, true)
    if (flags & 1) {
      throw new Error('Encrypted KMZ archives are not supported')
    }
    const method = view.getUint16(cursor + 10, true)
    const compressedSize = view.getUint32(cursor + 20, true)
    const uncompressedSize = view.getUint32(cursor + 24, true)
    const nameLen = view.getUint16(cursor + 28, true)
    const extraLen = view.getUint16(cursor + 30, true)
    const commentLen = view.getUint16(cursor + 32, true)
    const lfhOffset = view.getUint32(cursor + 42, true)
    if (cursor + 46 + nameLen + extraLen + commentLen > buf.length) {
      throw new Error('Invalid KMZ central directory entry length')
    }
    const name = decoder.decode(buf.subarray(cursor + 46, cursor + 46 + nameLen))
    cursor += 46 + nameLen + extraLen + commentLen

    if (name.endsWith('/')) continue
    totalUncompressed += uncompressedSize
    if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
      throw new Error('KMZ archive exceeds safe uncompressed size limit')
    }

    if (lfhOffset + 30 > buf.length || view.getUint32(lfhOffset, true) !== 0x04034b50) {
      throw new Error('Invalid KMZ local file header')
    }
    const lfhNameLen = view.getUint16(lfhOffset + 26, true)
    const lfhExtraLen = view.getUint16(lfhOffset + 28, true)
    const dataStart = lfhOffset + 30 + lfhNameLen + lfhExtraLen
    if (dataStart + compressedSize > buf.length) {
      throw new Error('Invalid KMZ entry bounds')
    }

    const rawSlice = buf.subarray(dataStart, dataStart + compressedSize)
    let data: Uint8Array
    if (method === 0) {
      data = new Uint8Array(rawSlice)
    } else if (method === 8) {
      data = await inflateRaw(rawSlice)
    } else {
      throw new Error(`Unsupported KMZ compression method: ${method}`)
    }
    files.set(name, data)
  }

  let kmlKey: string | undefined
  for (const key of files.keys()) {
    if (key.toLowerCase() === 'doc.kml') {
      kmlKey = key
      break
    }
    if (!kmlKey && key.toLowerCase().endsWith('.kml')) {
      kmlKey = key
    }
  }
  if (!kmlKey) {
    throw new Error('No .kml document found inside KMZ archive')
  }

  const kmlText = decoder.decode(files.get(kmlKey)!)
  const images = new Map<string, Uint8Array>()
  for (const [key, data] of files.entries()) {
    if (key !== kmlKey && /\.(png|jpe?g|webp|gif|bmp)$/i.test(key)) {
      images.set(key, data)
    }
  }
  return { kmlText, images }
}

function unescapeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()
}

function extractBlocks(xml: string, tag: string): string[] {
  const re = new RegExp(
    `<(?:[a-z0-9_-]+:)?${tag}\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-z0-9_-]+:)?${tag}>`,
    'gi',
  )
  const out: string[] = []
  let match: RegExpExecArray | null
  while ((match = re.exec(xml)) !== null) {
    out.push(match[1])
  }
  return out
}

function firstTagText(xml: string, tag: string): string | undefined {
  const re = new RegExp(
    `<(?:[a-z0-9_-]+:)?${tag}\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-z0-9_-]+:)?${tag}>`,
    'i',
  )
  const match = re.exec(xml)
  return match ? unescapeXml(match[1]) : undefined
}

function parseCoordinates(raw: string, isRing = false): LatLon[] {
  const tokens = raw.trim().split(/\s+/)
  const out: LatLon[] = []
  for (const token of tokens) {
    if (!token) continue
    const parts = token.split(',')
    if (parts.length < 2) continue
    const lon = Number(parts[0])
    const lat = Number(parts[1])
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      out.push({ lat, lon })
    }
  }
  if (isRing && out.length >= 2) {
    const first = out[0]
    const last = out[out.length - 1]
    if (Math.abs(first.lat - last.lat) < 1e-10 && Math.abs(first.lon - last.lon) < 1e-10) {
      out.pop()
    }
  }
  return out
}

function parsePolygonBlock(polyXml: string, name: string): KmlPolygon | undefined {
  const outerBlock = extractBlocks(polyXml, 'outerBoundaryIs')[0]
  if (!outerBlock) return undefined
  const outerCoordRaw = firstTagText(outerBlock, 'coordinates')
  if (!outerCoordRaw) return undefined
  const outer = parseCoordinates(outerCoordRaw, true)
  if (outer.length < 3) return undefined

  const holes: LatLon[][] = []
  for (const innerBlock of extractBlocks(polyXml, 'innerBoundaryIs')) {
    const innerRaw = firstTagText(innerBlock, 'coordinates')
    if (!innerRaw) continue
    const ring = parseCoordinates(innerRaw, true)
    if (ring.length >= 3) holes.push(ring)
  }
  return { name, outer, holes }
}

export function parseKml(xmlText: string): ParsedKml {
  const clean = xmlText.replace(/<!--[\s\S]*?-->/g, '')
  const docOpenMatch = /<(?:[a-z0-9_-]+:)?Document\b[^>]*>([\s\S]*)/i.exec(clean)
  const docHead = (docOpenMatch ? docOpenMatch[1] : clean).split(/<(?:[a-z0-9_-]+:)?(?:Placemark|Folder|GroundOverlay)\b/i)[0]
  const name = firstTagText(docHead, 'name') || firstTagText(clean, 'name')

  const polygons: KmlPolygon[] = []
  const lines: LatLon[][] = []
  const points: { name: string; lat: number; lon: number }[] = []

  const placemarks = extractBlocks(clean, 'Placemark')
  const sources = placemarks.length > 0 ? placemarks : [clean]

  for (const block of sources) {
    const pName = firstTagText(block, 'name') ?? ''
    for (const polyBlock of extractBlocks(block, 'Polygon')) {
      const poly = parsePolygonBlock(polyBlock, pName || `Polygon ${polygons.length + 1}`)
      if (poly) polygons.push(poly)
    }
    for (const lineBlock of extractBlocks(block, 'LineString')) {
      const raw = firstTagText(lineBlock, 'coordinates')
      if (!raw) continue
      const pts = parseCoordinates(raw)
      if (pts.length >= 2) lines.push(pts)
    }
    for (const pointBlock of extractBlocks(block, 'Point')) {
      const raw = firstTagText(pointBlock, 'coordinates')
      if (!raw) continue
      const pts = parseCoordinates(raw)
      if (pts.length >= 1) {
        points.push({ name: pName || `Pin ${points.length + 1}`, lat: pts[0].lat, lon: pts[0].lon })
      }
    }
  }

  let overlay: KmlOverlay | undefined
  const overlayBlock = extractBlocks(clean, 'GroundOverlay')[0]
  if (overlayBlock) {
    const iconBlock = extractBlocks(overlayBlock, 'Icon')[0] ?? overlayBlock
    const href = firstTagText(iconBlock, 'href') ?? ''
    const box = extractBlocks(overlayBlock, 'LatLonBox')[0]
    if (box) {
      const north = Number(firstTagText(box, 'north'))
      const south = Number(firstTagText(box, 'south'))
      const east = Number(firstTagText(box, 'east'))
      const west = Number(firstTagText(box, 'west'))
      const rotation = Number(firstTagText(box, 'rotation') ?? '0')
      if ([north, south, east, west].every(Number.isFinite)) {
        overlay = {
          href,
          north,
          south,
          east,
          west,
          rotation: Number.isFinite(rotation) ? rotation : 0,
        }
      }
    }
  }

  return { name, polygons, lines, points, overlay }
}

function validLatLon(lat: number, lon: number): LatLon | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  return { lat, lon }
}

export function parseGeoLocation(input: string): LatLon | null {
  const raw = input.trim()
  if (!raw) return null

  const pinMatch = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(raw)
  if (pinMatch) {
    const parsed = validLatLon(Number(pinMatch[1]), Number(pinMatch[2]))
    if (parsed) return parsed
  }

  const atMatch = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,a-z0-9./-]|$)/i.exec(raw)
  if (atMatch) {
    const parsed = validLatLon(Number(atMatch[1]), Number(atMatch[2]))
    if (parsed) return parsed
  }

  const queryMatch = /[?&](?:q|query|ll|center|destination)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i.exec(raw)
  if (queryMatch) {
    const parsed = validLatLon(Number(queryMatch[1]), Number(queryMatch[2]))
    if (parsed) return parsed
  }

  const dmsRegex =
    /(\d{1,3})\s*[°º]\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|'')?\s*([NS])\s*[,;\s]+\s*(\d{1,3})\s*[°º]\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|'')?\s*([EW])/i
  const dmsMatch = dmsRegex.exec(raw)
  if (dmsMatch) {
    const latDeg = Number(dmsMatch[1]) + Number(dmsMatch[2]) / 60 + Number(dmsMatch[3]) / 3600
    const lonDeg = Number(dmsMatch[5]) + Number(dmsMatch[6]) / 60 + Number(dmsMatch[7]) / 3600
    const lat = dmsMatch[4].toUpperCase() === 'S' ? -latDeg : latDeg
    const lon = dmsMatch[8].toUpperCase() === 'W' ? -lonDeg : lonDeg
    const parsed = validLatLon(lat, lon)
    if (parsed) return parsed
  }

  const pairMatch = /^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/.exec(raw)
  if (pairMatch) {
    return validLatLon(Number(pairMatch[1]), Number(pairMatch[2]))
  }

  return null
}

function toLatLonRing(coords: unknown, isRing: boolean): LatLon[] {
  if (!Array.isArray(coords)) return []
  const out: LatLon[] = []
  for (const item of coords) {
    if (!Array.isArray(item) || item.length < 2) continue
    const lon = Number(item[0])
    const lat = Number(item[1])
    if (validLatLon(lat, lon)) out.push({ lat, lon })
  }
  if (isRing && out.length >= 2) {
    const first = out[0]
    const last = out[out.length - 1]
    if (Math.abs(first.lat - last.lat) < 1e-10 && Math.abs(first.lon - last.lon) < 1e-10) {
      out.pop()
    }
  }
  return out
}

export function parseGeoJson(jsonText: string): ParsedKml {
  let root: unknown
  try {
    root = JSON.parse(jsonText)
  } catch {
    throw new Error('Invalid GeoJSON file')
  }
  const polygons: KmlPolygon[] = []
  const lines: LatLon[][] = []
  const points: { name: string; lat: number; lon: number }[] = []
  let docName: string | undefined

  function pushPolygon(rings: unknown, label: string) {
    if (!Array.isArray(rings) || rings.length === 0) return
    const outer = toLatLonRing(rings[0], true)
    if (outer.length < 3) return
    const holes = rings
      .slice(1)
      .map((r) => toLatLonRing(r, true))
      .filter((r) => r.length >= 3)
    polygons.push({ name: label || `Polygon ${polygons.length + 1}`, outer, holes })
  }

  function visitGeometry(geom: Record<string, unknown>, label: string) {
    const type = String(geom.type ?? '')
    const coords = geom.coordinates
    if (type === 'Polygon') {
      pushPolygon(coords, label)
    } else if (type === 'MultiPolygon' && Array.isArray(coords)) {
      for (const poly of coords) pushPolygon(poly, label)
    } else if (type === 'LineString') {
      const line = toLatLonRing(coords, false)
      if (line.length >= 2) lines.push(line)
    } else if (type === 'MultiLineString' && Array.isArray(coords)) {
      for (const seg of coords) {
        const line = toLatLonRing(seg, false)
        if (line.length >= 2) lines.push(line)
      }
    } else if (type === 'Point' && Array.isArray(coords) && coords.length >= 2) {
      const pt = validLatLon(Number(coords[1]), Number(coords[0]))
      if (pt) points.push({ name: label || `Pin ${points.length + 1}`, ...pt })
    } else if (type === 'MultiPoint' && Array.isArray(coords)) {
      for (const c of coords) {
        if (!Array.isArray(c) || c.length < 2) continue
        const pt = validLatLon(Number(c[1]), Number(c[0]))
        if (pt) points.push({ name: label || `Pin ${points.length + 1}`, ...pt })
      }
    } else if (type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
      for (const g of geom.geometries) {
        if (g && typeof g === 'object') visitGeometry(g as Record<string, unknown>, label)
      }
    }
  }

  function visitNode(node: unknown) {
    if (!node || typeof node !== 'object') return
    const obj = node as Record<string, unknown>
    if (typeof obj.name === 'string' && !docName) docName = obj.name
    const type = String(obj.type ?? '')
    if (type === 'FeatureCollection' && Array.isArray(obj.features)) {
      for (const f of obj.features) visitNode(f)
      return
    }
    if (type === 'Feature') {
      const props = (obj.properties && typeof obj.properties === 'object' ? obj.properties : {}) as Record<
        string,
        unknown
      >
      const label = String(props.name ?? props.title ?? props.label ?? '')
      if (label && !docName) docName = label
      if (obj.geometry && typeof obj.geometry === 'object') {
        visitGeometry(obj.geometry as Record<string, unknown>, label)
      }
      return
    }
    visitGeometry(obj, '')
  }

  visitNode(root)
  if (polygons.length === 0 && lines.length === 0 && points.length === 0) {
    throw new Error('GeoJSON contains no plot polygon, line, or point')
  }
  return { name: docName, polygons, lines, points }
}

export function parseEarthDocument(text: string): ParsedKml {
  const trimmed = text.trim()
  if (!trimmed) throw new Error('Empty Earth input')
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return parseGeoJson(trimmed)
  }
  return parseKml(trimmed)
}

export function googleEarthWebUrl(lat: number, lon: number, radiusM = 35): string {
  const altitude = Math.max(120, Math.round(radiusM * 5.2))
  const distance = Math.max(180, Math.round(radiusM * 7.4))
  return `https://earth.google.com/web/@${lat.toFixed(6)},${lon.toFixed(6)},${altitude}a,${distance}d,35y,0h,0t,0r`
}

export function googleMapsUrl(lat: number, lon: number): string {
  return `https://www.google.com/maps/@${lat.toFixed(6)},${lon.toFixed(6)},19z`
}

export function geoBoundarySvgPath(
  geo: Pick<GeoPlot, 'boundary' | 'holes'> | undefined,
  box: { x: number; y: number; width: number; height: number },
): string | null {
  if (!geo?.boundary || geo.boundary.length < 3) return null
  return [geo.boundary, ...(geo.holes ?? [])]
    .map(
      (ring) =>
        'M' +
        ring
          .map((pt) => (box.x + pt.x * box.width).toFixed(2) + ' ' + (box.y + pt.y * box.height).toFixed(2))
          .join('L') +
        'Z',
    )
    .join(' ')
}

export function sampleEarthPlotKml(): string {
  const lat0 = 26.9124
  const lon0 = 75.7873
  const mLat = metersPerDegLat(lat0)
  const mLon = metersPerDegLon(lat0)
  const pt = (eastFt: number, northFt: number) => {
    const lat = lat0 + (northFt * FT_TO_M) / mLat
    const lon = lon0 + (eastFt * FT_TO_M) / mLon
    return `${lon.toFixed(7)},${lat.toFixed(7)},0`
  }
  const corners: [number, number][] = [
    [-30, -20],
    [30, -20],
    [30, 20],
    [-30, 20],
    [-30, -20],
  ]
  const rad = degToRad(14)
  const rot = ([x, y]: [number, number]) =>
    pt(x * Math.cos(rad) + y * Math.sin(rad), -x * Math.sin(rad) + y * Math.cos(rad))
  const polyCoords = corners.map(rot).join(' ')
  const roadCoords = [
    rot([-36, 26]),
    rot([36, 26]),
  ].join(' ')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2">',
    '<Document><name>Sample Jaipur Plot (60 x 40 ft)</name>',
    `<Placemark><name>Plot Boundary</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${polyCoords}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`,
    `<Placemark><name>North Road</name><LineString><coordinates>${roadCoords}</coordinates></LineString></Placemark>`,
    `<Placemark><name>Main Gate</name><Point><coordinates>${rot([8, 20])}</coordinates></Point></Placemark>`,
    `<Placemark><name>Kitchen</name><Point><coordinates>${rot([20, -12])}</coordinates></Point></Placemark>`,
    `<Placemark><name>Master Bedroom</name><Point><coordinates>${rot([-18, -12])}</coordinates></Point></Placemark>`,
    '</Document></kml>',
  ].join('\n')
}

function signedArea(ring: Point[]): number {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    sum += a.x * b.y - b.x * a.y
  }
  return sum / 2
}

function ringCentroid(ring: Point[]): { area: number; centroid: Point } {
  const sArea = signedArea(ring)
  if (Math.abs(sArea) < 1e-9) {
    const avgX = ring.reduce((s, p) => s + p.x, 0) / Math.max(1, ring.length)
    const avgY = ring.reduce((s, p) => s + p.y, 0) / Math.max(1, ring.length)
    return { area: 0, centroid: { x: avgX, y: avgY } }
  }
  let cx = 0
  let cy = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    const cross = a.x * b.y - b.x * a.y
    cx += (a.x + b.x) * cross
    cy += (a.y + b.y) * cross
  }
  const factor = 1 / (6 * sArea)
  return { area: Math.abs(sArea), centroid: { x: cx * factor, y: cy * factor } }
}

function ringPerimeter(ring: Point[]): number {
  let total = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    total += Math.hypot(b.x - a.x, b.y - a.y)
  }
  return total
}

function pointInRing(p: Point, ring: Point[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x
    const yi = ring[i].y
    const xj = ring[j].x
    const yj = ring[j].y
    const crosses = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi || 1e-12) + xi
    if (crosses) inside = !inside
  }
  return inside
}

function convexHull(points: Point[]): Point[] {
  if (points.length <= 3) return points
  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x))
  const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)

  const lower: Point[] = []
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop()
    }
    lower.push(p)
  }
  const upper: Point[] = []
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i]
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop()
    }
    upper.push(p)
  }
  lower.pop()
  upper.pop()
  return [...lower, ...upper]
}

function minimumObb(points: Point[]): { width: number; height: number; angleDeg: number } {
  const hull = convexHull(points)
  if (hull.length < 3) {
    return { width: 0, height: 0, angleDeg: 0 }
  }
  let bestArea = Infinity
  let bestW = 0
  let bestH = 0
  let bestAngle = 0

  for (let i = 0; i < hull.length; i++) {
    const a = hull[i]
    const b = hull[(i + 1) % hull.length]
    const theta = Math.atan2(b.y - a.y, b.x - a.x)
    const cos = Math.cos(theta)
    const sin = Math.sin(theta)
    let minU = Infinity
    let maxU = -Infinity
    let minV = Infinity
    let maxV = -Infinity
    for (const p of hull) {
      const u = p.x * cos + p.y * sin
      const v = -p.x * sin + p.y * cos
      if (u < minU) minU = u
      if (u > maxU) maxU = u
      if (v < minV) minV = v
      if (v > maxV) maxV = v
    }
    const w = maxU - minU
    const h = maxV - minV
    const area = w * h
    if (area < bestArea) {
      bestArea = area
      bestW = Math.max(w, h)
      bestH = Math.min(w, h)
      bestAngle = (theta * 180) / Math.PI
    }
  }
  return { width: bestW, height: bestH, angleDeg: ((bestAngle % 90) + 90) % 90 }
}

function closestPointOnSegment(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  if (lenSq < 1e-12) return a
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq))
  return { x: a.x + t * dx, y: a.y + t * dy }
}

function frontageBearingFromLines(linesFt: Point[][], originFt: Point): number | undefined {
  let bestDist = Infinity
  let bestPt: Point | undefined
  for (const line of linesFt) {
    for (let i = 0; i < line.length - 1; i++) {
      const q = closestPointOnSegment(originFt, line[i], line[i + 1])
      const d = Math.hypot(q.x - originFt.x, q.y - originFt.y)
      if (d < bestDist) {
        bestDist = d
        bestPt = q
      }
    }
  }
  if (!bestPt || bestDist < 1e-6) return undefined
  const deg = (Math.atan2(bestPt.x - originFt.x, bestPt.y - originFt.y) * 180) / Math.PI
  return ((deg % 360) + 360) % 360
}

export function projectLatLonToFrame(lat: number, lon: number, geo: GeoPlot): Point {
  const eastFt = (lon - geo.lon) * metersPerDegLon(geo.lat) * M_TO_FT
  const northFt = (lat - geo.lat) * metersPerDegLat(geo.lat) * M_TO_FT
  const w = Math.max(1e-6, geo.frameWidthFt)
  const h = Math.max(1e-6, geo.frameHeightFt)
  return {
    x: geo.geoOrigin.x + eastFt / w,
    y: geo.geoOrigin.y - northFt / h,
  }
}

function framePointToLatLon(p: Point, geo: GeoPlot, extraRotateDeg = 0): LatLon {
  const dxFt = (p.x - geo.geoOrigin.x) * geo.frameWidthFt
  const dyFt = (geo.geoOrigin.y - p.y) * geo.frameHeightFt
  const rad = degToRad(extraRotateDeg)
  const eastFt = dxFt * Math.cos(rad) - dyFt * Math.sin(rad)
  const northFt = dxFt * Math.sin(rad) + dyFt * Math.cos(rad)
  return {
    lat: geo.lat + (northFt * FT_TO_M) / metersPerDegLat(geo.lat),
    lon: geo.lon + (eastFt * FT_TO_M) / metersPerDegLon(geo.lat),
  }
}

export function buildGeoPlot(
  parsed: ParsedKml,
  options?: { polygonIndex?: number; overlayDims?: { width: number; height: number } },
): {
  geo: GeoPlot
  aspect: number
  centroidOutside: boolean
  autoSize?: Dimensions
  obbAngleDeg?: number
  overlayFrame?: { x: number; y: number; width: number; height: number }
} {
  const idx = options?.polygonIndex ?? 0
  const selected = parsed.polygons[idx]
  if (selected && (selected.outer.length > 5000 || selected.holes.some((h) => h.length > 5000))) {
    throw new Error('Polygon exceeds 5,000 vertex limit')
  }

  const seedPts: LatLon[] = []
  if (selected) {
    seedPts.push(...selected.outer)
    for (const h of selected.holes) seedPts.push(...h)
  }
  if (parsed.overlay) {
    seedPts.push(
      { lat: parsed.overlay.north, lon: parsed.overlay.west },
      { lat: parsed.overlay.south, lon: parsed.overlay.east },
    )
  }
  if (!selected && !parsed.overlay) {
    for (const l of parsed.lines) seedPts.push(...l)
    for (const p of parsed.points) seedPts.push({ lat: p.lat, lon: p.lon })
  }

  if (seedPts.length === 0) {
    throw new Error('KML does not contain a polygon, ground overlay, line, or point')
  }

  const lats = seedPts.map((p) => p.lat)
  const lons = seedPts.map((p) => p.lon)
  const refLat = (Math.min(...lats) + Math.max(...lats)) / 2
  const refLon = (Math.min(...lons) + Math.max(...lons)) / 2
  const mLat = metersPerDegLat(refLat)
  const mLon = metersPerDegLon(refLat)

  const toFeet = (pt: LatLon): Point => ({
    x: (pt.lon - refLon) * mLon * M_TO_FT,
    y: (pt.lat - refLat) * mLat * M_TO_FT,
  })

  let ovBounds: { minX: number; maxX: number; minY: number; maxY: number } | undefined
  if (parsed.overlay) {
    const ov = parsed.overlay
    const midPt = toFeet({ lat: (ov.north + ov.south) / 2, lon: (ov.east + ov.west) / 2 })
    const halfW = ((ov.east - ov.west) * mLon * M_TO_FT) / 2
    const halfH = ((ov.north - ov.south) * mLat * M_TO_FT) / 2
    const rad = degToRad(-ov.rotation)
    let oMinX = Infinity
    let oMaxX = -Infinity
    let oMinY = Infinity
    let oMaxY = -Infinity
    const corners: [number, number][] = [
      [-halfW, -halfH],
      [halfW, -halfH],
      [halfW, halfH],
      [-halfW, halfH],
    ]
    for (const [cx, cy] of corners) {
      const rx = midPt.x + cx * Math.cos(rad) - cy * Math.sin(rad)
      const ry = midPt.y + cx * Math.sin(rad) + cy * Math.cos(rad)
      if (rx < oMinX) oMinX = rx
      if (rx > oMaxX) oMaxX = rx
      if (ry < oMinY) oMinY = ry
      if (ry > oMaxY) oMaxY = ry
    }
    ovBounds = { minX: oMinX, maxX: oMaxX, minY: oMinY, maxY: oMaxY }
  }

  if (!selected) {
    let minX = ovBounds ? ovBounds.minX : Infinity
    let maxX = ovBounds ? ovBounds.maxX : -Infinity
    let minY = ovBounds ? ovBounds.minY : Infinity
    let maxY = ovBounds ? ovBounds.maxY : -Infinity
    for (const pt of parsed.points.map((p) => toFeet({ lat: p.lat, lon: p.lon }))) {
      if (pt.x < minX) minX = pt.x
      if (pt.x > maxX) maxX = pt.x
      if (pt.y < minY) minY = pt.y
      if (pt.y > maxY) maxY = pt.y
    }
    if (!ovBounds) {
      const padX = Math.max(40, (maxX - minX) * 0.2)
      const padY = Math.max(40, (maxY - minY) * 0.2)
      minX -= padX
      maxX += padX
      minY -= padY
      maxY += padY
    }
    const frameWidthFt = Math.max(10, maxX - minX)
    const frameHeightFt = Math.max(10, maxY - minY)
    const centerLat = refLat + (((minY + maxY) / 2) * FT_TO_M) / mLat
    const centerLon = refLon + (((minX + maxX) / 2) * FT_TO_M) / mLon
    const overlayFrame = ovBounds
      ? {
          x: (ovBounds.minX - minX) / frameWidthFt,
          y: (maxY - ovBounds.maxY) / frameHeightFt,
          width: (ovBounds.maxX - ovBounds.minX) / frameWidthFt,
          height: (ovBounds.maxY - ovBounds.minY) / frameHeightFt,
        }
      : undefined
    const linesFt = parsed.lines.map((line) => line.map(toFeet))
    const frontageDeg = frontageBearingFromLines(linesFt, { x: (minX + maxX) / 2, y: (minY + maxY) / 2 })
    const geo: GeoPlot = {
      lat: centerLat,
      lon: centerLon,
      geoOrigin: { x: 0.5, y: 0.5 },
      frameWidthFt,
      frameHeightFt,
      frontageDeg,
    }
    return { geo, aspect: frameWidthFt / frameHeightFt, centroidOutside: false, overlayFrame }
  }

  const outerFt = selected.outer.map(toFeet)
  const holesFt = selected.holes.map((h) => h.map(toFeet))

  const outerMetrics = ringCentroid(outerFt)
  let netArea = outerMetrics.area
  let sumX = outerMetrics.area * outerMetrics.centroid.x
  let sumY = outerMetrics.area * outerMetrics.centroid.y
  let perimeterFt = ringPerimeter(outerFt)

  for (const h of holesFt) {
    const hm = ringCentroid(h)
    netArea -= hm.area
    sumX -= hm.area * hm.centroid.x
    sumY -= hm.area * hm.centroid.y
    perimeterFt += ringPerimeter(h)
  }
  const areaSqFt = Math.max(0, netArea)
  if (areaSqFt <= 1) {
    throw new Error('Selected KML polygon has zero area')
  }
  const centroidFt: Point = { x: sumX / areaSqFt, y: sumY / areaSqFt }

  const xs = outerFt.map((p) => p.x)
  const ys = outerFt.map((p) => p.y)
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  let minY = Math.min(...ys)
  let maxY = Math.max(...ys)
  if (ovBounds) {
    minX = Math.min(minX, ovBounds.minX)
    maxX = Math.max(maxX, ovBounds.maxX)
    minY = Math.min(minY, ovBounds.minY)
    maxY = Math.max(maxY, ovBounds.maxY)
  }
  const frameWidthFt = Math.max(1e-3, maxX - minX)
  const frameHeightFt = Math.max(1e-3, maxY - minY)

  const normPt = (p: Point): Point => ({
    x: (p.x - minX) / frameWidthFt,
    y: (maxY - p.y) / frameHeightFt,
  })

  const boundary = outerFt.map(normPt)
  const holes = holesFt.map((h) => h.map(normPt))
  const geoOrigin = normPt(centroidFt)

  const centroidLat = refLat + (centroidFt.y * FT_TO_M) / mLat
  const centroidLon = refLon + (centroidFt.x * FT_TO_M) / mLon

  const obb = minimumObb(outerFt)
  const obbArea = obb.width * obb.height
  const rectangularity = obbArea > 1e-6 ? areaSqFt / obbArea : 0
  const autoSize: Dimensions | undefined =
    rectangularity >= 0.96 &&
    obb.width <= MAX_AUTO_SIZE_FT &&
    obb.height <= MAX_AUTO_SIZE_FT &&
    obb.width >= 1 &&
    obb.height >= 1
      ? { length: Math.round(obb.width * 12), width: Math.round(obb.height * 12) }
      : undefined

  const insideOuter = pointInRing(centroidFt, outerFt)
  const insideHole = holesFt.some((h) => pointInRing(centroidFt, h))
  const centroidOutside = !insideOuter || insideHole

  const linesFt = parsed.lines.map((line) => line.map(toFeet))
  const frontageDeg = frontageBearingFromLines(linesFt, centroidFt)

  const overlayFrame = ovBounds
    ? {
        x: (ovBounds.minX - minX) / frameWidthFt,
        y: (maxY - ovBounds.maxY) / frameHeightFt,
        width: (ovBounds.maxX - ovBounds.minX) / frameWidthFt,
        height: (ovBounds.maxY - ovBounds.minY) / frameHeightFt,
      }
    : undefined

  const geo: GeoPlot = {
    lat: centroidLat,
    lon: centroidLon,
    geoOrigin,
    frameWidthFt,
    frameHeightFt,
    obbWidthFt: obb.width,
    obbHeightFt: obb.height,
    areaSqFt,
    perimeterFt,
    frontageDeg,
    boundary,
    holes: holes.length > 0 ? holes : undefined,
  }

  return {
    geo,
    aspect: frameWidthFt / frameHeightFt,
    centroidOutside,
    autoSize,
    obbAngleDeg: obb.angleDeg,
    overlayFrame,
  }
}

function ensureCcw(ring: Point[]): Point[] {
  return signedArea(ring) >= 0 ? ring : [...ring].reverse()
}

function clipSubjectToEdge(subject: Point[], a: Point, b: Point): Point[] {
  if (subject.length === 0) return []
  const inside = (p: Point) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= -1e-9
  const intersect = (s: Point, e: Point): Point => {
    const dx1 = b.x - a.x
    const dy1 = b.y - a.y
    const dx2 = e.x - s.x
    const dy2 = e.y - s.y
    const denom = dx1 * dy2 - dy1 * dx2
    if (Math.abs(denom) < 1e-12) return e
    const t = (dx1 * (a.y - s.y) - dy1 * (a.x - s.x)) / denom
    return { x: s.x + t * dx2, y: s.y + t * dy2 }
  }

  const output: Point[] = []
  let s = subject[subject.length - 1]
  let sIn = inside(s)
  for (const e of subject) {
    const eIn = inside(e)
    if (eIn) {
      if (!sIn) output.push(intersect(s, e))
      output.push(e)
    } else if (sIn) {
      output.push(intersect(s, e))
    }
    s = e
    sIn = eIn
  }
  return output
}

function clipPolygonToConvex(subject: Point[], clipCcw: Point[]): Point[] {
  let out = subject
  for (let i = 0; i < clipCcw.length; i++) {
    const a = clipCcw[i]
    const b = clipCcw[(i + 1) % clipCcw.length]
    out = clipSubjectToEdge(out, a, b)
    if (out.length === 0) break
  }
  return out
}

export function zoneAreas(
  boundary: Point[],
  holes: Point[][],
  center: Point,
  aspect: number,
  frameWidthFt: number,
  frameHeightFt: number,
): ZoneArea[] {
  const safeW = frameWidthFt > 0 ? frameWidthFt : aspect * 100
  const safeH = frameHeightFt > 0 ? frameHeightFt : 100
  const toFeet = (p: Point): Point => ({
    x: (p.x - center.x) * safeW,
    y: (center.y - p.y) * safeH,
  })
  const outerFt = boundary.map(toFeet)
  const holesFt = holes.map((h) => h.map(toFeet))
  const R = 4 * (safeW + safeH + 100)

  const rawAreas = zones.map((z, i) => {
    const centerDeg = i * 22.5
    const a1 = degToRad(centerDeg - 11.25)
    const a2 = degToRad(centerDeg + 11.25)
    // Compass angle clockwise from North: (R*sin(a), R*cos(a)).
    // Moving a1 -> a2 clockwise means origin -> p2 -> p1 is CCW!
    const p1 = { x: R * Math.sin(a1), y: R * Math.cos(a1) }
    const p2 = { x: R * Math.sin(a2), y: R * Math.cos(a2) }
    const wedge = ensureCcw([{ x: 0, y: 0 }, p2, p1])

    const clippedOuter = clipPolygonToConvex(outerFt, wedge)
    let area = clippedOuter.length >= 3 ? Math.abs(signedArea(clippedOuter)) : 0
    for (const h of holesFt) {
      const clippedHole = clipPolygonToConvex(h, wedge)
      if (clippedHole.length >= 3) {
        area -= Math.abs(signedArea(clippedHole))
      }
    }
    return { code: z.code, areaSqFt: Math.max(0, area) }
  })

  const total = rawAreas.reduce((s, r) => s + r.areaSqFt, 0)
  return rawAreas.map((r) => {
    const percent = total > 0 ? (r.areaSqFt / total) * 100 : 0
    const band: ZoneArea['band'] = percent < 4.5 ? 'low' : percent > 8.5 ? 'high' : 'balanced'
    return { code: r.code, areaSqFt: r.areaSqFt, percent, band }
  })
}

function dominantWallAngleRad(ring: Point[]): number {
  let sumCos = 0
  let sumSin = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i]
    const b = ring[(i + 1) % ring.length]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (len < 1e-6) continue
    const theta = Math.atan2(b.y - a.y, b.x - a.x)
    sumCos += len * Math.cos(4 * theta)
    sumSin += len * Math.sin(4 * theta)
  }
  if (Math.hypot(sumCos, sumSin) < 1e-6) return 0
  return Math.atan2(sumSin, sumCos) / 4
}

export function suggestCornersFromPolygon(
  boundary: Point[],
  holes: Point[][],
  frameWidthFt: number,
  frameHeightFt: number,
): CornerSuggestion {
  const safeW = Math.max(1e-3, frameWidthFt)
  const safeH = Math.max(1e-3, frameHeightFt)
  const toFeet = (p: Point): Point => ({ x: p.x * safeW, y: (1 - p.y) * safeH })
  const rawOuter = boundary.map(toFeet)
  const rawHoles = holes.map((h) => h.map(toFeet))

  const wallRad = dominantWallAngleRad(rawOuter)
  const cos = Math.cos(-wallRad)
  const sin = Math.sin(-wallRad)
  const rotatePt = (p: Point): Point => ({
    x: p.x * cos - p.y * sin,
    y: p.x * sin + p.y * cos,
  })
  const rotOuter = rawOuter.map(rotatePt)
  const rotHoles = rawHoles.map((h) => h.map(rotatePt))

  const xs = rotOuter.map((p) => p.x)
  const ys = rotOuter.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const rotW = Math.max(1e-3, maxX - minX)
  const rotH = Math.max(1e-3, maxY - minY)

  const shiftPt = (p: Point): Point => ({ x: p.x - minX, y: p.y - minY })
  const outerFt = rotOuter.map(shiftPt)
  const holesFt = rotHoles.map((h) => h.map(shiftPt))

  // Fill ratio per 3x3 cell: row 0 = North (top, y in 2H/3..H), row 2 = South (0..H/3)
  const fill: number[][] = Array.from({ length: 3 }, () => [0, 0, 0])
  const cellArea = (rotW / 3) * (rotH / 3)

  for (let r = 0; r < 3; r++) {
    const yMax = ((3 - r) / 3) * rotH
    const yMin = ((2 - r) / 3) * rotH
    for (let c = 0; c < 3; c++) {
      const xMin = (c / 3) * rotW
      const xMax = ((c + 1) / 3) * rotW
      const box: Point[] = [
        { x: xMin, y: yMin },
        { x: xMax, y: yMin },
        { x: xMax, y: yMax },
        { x: xMin, y: yMax },
      ]
      const clippedOuter = clipPolygonToConvex(outerFt, box)
      let area = clippedOuter.length >= 3 ? Math.abs(signedArea(clippedOuter)) : 0
      for (const h of holesFt) {
        const clippedHole = clipPolygonToConvex(h, box)
        if (clippedHole.length >= 3) {
          area -= Math.abs(signedArea(clippedHole))
        }
      }
      fill[r][c] = Math.max(0, Math.min(1, area / cellArea))
    }
  }

  const corners: CornerSuggestion['corners'] = {}
  const defs: { key: 'NW' | 'NE' | 'SW' | 'SE'; r: number; c: number; otherR: number; otherC: number }[] = [
    { key: 'NW', r: 0, c: 0, otherR: 2, otherC: 2 },
    { key: 'NE', r: 0, c: 2, otherR: 2, otherC: 0 },
    { key: 'SW', r: 2, c: 0, otherR: 0, otherC: 2 },
    { key: 'SE', r: 2, c: 2, otherR: 0, otherC: 0 },
  ]

  for (const d of defs) {
    const f = fill[d.r][d.c]
    const rowAdj = fill[d.r][1]
    const colAdj = fill[1][d.c]
    if (f < 0.65 && rowAdj >= 0.75 && colAdj >= 0.75) {
      corners[d.key] = 'cut'
      continue
    }
    if (f >= 0.75) {
      const horizWing = colAdj >= 0.75 && rowAdj < 0.45 && fill[d.r][d.otherC] < 0.45
      const vertWing = rowAdj >= 0.75 && colAdj < 0.45 && fill[d.otherR][d.c] < 0.45
      if (horizWing || vertWing) {
        corners[d.key] = 'extension'
      }
    }
  }

  const westCut =
    fill[1][0] < 0.55 &&
    fill[0][0] >= 0.75 &&
    fill[2][0] >= 0.75 &&
    corners.NW !== 'cut' &&
    corners.SW !== 'cut'

  return { corners, westCut }
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function formatRingCoords(pts: LatLon[]): string {
  if (pts.length === 0) return ''
  const closed = [...pts, pts[0]]
  return closed.map((p) => `${p.lon.toFixed(6)},${p.lat.toFixed(6)},0`).join(' ')
}

export function exportKml(
  property: Property,
  checks: Inspection[],
  options?: { radiusM?: number; docName?: string; anchor?: LatLon },
): string {
  const radiusM = Math.max(5, options?.radiusM ?? 35)
  const isGeo = property.plan === 'geo' && property.geo != null
  const sizeLen = property.size?.length ?? 0
  const sizeWid = property.size?.width ?? 0
  const defaultSpanFt = sizeLen > 0 ? sizeLen / 12 : radiusM * 2 * M_TO_FT
  const safeAspect = property.aspect > 0 ? property.aspect : 1
  const frameWidthFt =
    isGeo && property.geo!.frameWidthFt > 0 ? property.geo!.frameWidthFt : defaultSpanFt
  const frameHeightFt =
    isGeo && property.geo!.frameHeightFt > 0
      ? property.geo!.frameHeightFt
      : sizeWid > 0
        ? sizeWid / 12
        : frameWidthFt / safeAspect

  const anchor = options?.anchor ?? { lat: 0, lon: 0 }
  const geo: GeoPlot =
    isGeo && property.geo
      ? { ...property.geo, frameWidthFt, frameHeightFt }
      : {
          lat: anchor.lat,
          lon: anchor.lon,
          geoOrigin: property.center ?? { x: 0.5, y: 0.5 },
          frameWidthFt,
          frameHeightFt,
        }

  const extraRotateDeg = isGeo ? 0 : property.north
  const centerPoint = property.center ?? geo.geoOrigin
  const originLatLon = isGeo
    ? framePointToLatLon(centerPoint, geo, 0)
    : anchor
  const docName = escapeXml(options?.docName ?? (property.name || 'Jyoti Vastu Chakra'))

  const mLat = metersPerDegLat(originLatLon.lat)
  const mLon = metersPerDegLon(originLatLon.lat)
  const polarLatLon = (bearingDeg: number, distM: number): LatLon => {
    const rad = degToRad(bearingDeg)
    return {
      lat: originLatLon.lat + (distM * Math.cos(rad)) / mLat,
      lon: originLatLon.lon + (distM * Math.sin(rad)) / mLon,
    }
  }

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<kml xmlns="http://www.opengis.net/kml/2.2">',
    `<Document><name>${docName}</name>`,
    '<Style id="jyBoundary"><LineStyle><color>ff6e2c4c</color><width>3</width></LineStyle><PolyStyle><color>408bd5f0</color></PolyStyle></Style>',
    '<Style id="jyBrahma"><IconStyle><scale>1.1</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/ylw-stars.png</href></Icon></IconStyle></Style>',
    '<Style id="jyNorth"><LineStyle><color>ff353aae</color><width>3.5</width></LineStyle><IconStyle><scale>0.85</scale><Icon><href>https://maps.google.com/mapfiles/kml/shapes/arrow.png</href></Icon></IconStyle></Style>',
    '<Style id="jyZone"><LineStyle><color>cc89456c</color><width>1.8</width></LineStyle><IconStyle><scale>0.65</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/wht-blank.png</href></Icon></IconStyle></Style>',
    '<Style id="jyEntry"><LineStyle><color>88a7c2d6</color><width>1</width></LineStyle><IconStyle><scale>0.55</scale></IconStyle></Style>',
    '<Style id="jyRoom"><IconStyle><scale>0.95</scale><Icon><href>https://maps.google.com/mapfiles/kml/paddle/purple-circle.png</href></Icon></IconStyle></Style>',
  ]

  if (isGeo && property.geo?.boundary && property.geo.boundary.length >= 3) {
    const outerLatLon = property.geo.boundary.map((p) => framePointToLatLon(p, geo, 0))
    const innerXml = (property.geo.holes ?? [])
      .map((h) => {
        const ring = h.map((p) => framePointToLatLon(p, geo, 0))
        return `<innerBoundaryIs><LinearRing><coordinates>${formatRingCoords(ring)}</coordinates></LinearRing></innerBoundaryIs>`
      })
      .join('')
    lines.push(
      `<Placemark><name>Plot Boundary</name><styleUrl>#jyBoundary</styleUrl><Polygon><outerBoundaryIs><LinearRing><coordinates>${formatRingCoords(outerLatLon)}</coordinates></LinearRing></outerBoundaryIs>${innerXml}</Polygon></Placemark>`,
    )
  }

  lines.push(
    `<Placemark><name>Brahmasthan (Center)</name><styleUrl>#jyBrahma</styleUrl><Point><coordinates>${originLatLon.lon.toFixed(6)},${originLatLon.lat.toFixed(6)},0</coordinates></Point></Placemark>`,
  )
  const northEnd = polarLatLon(0, radiusM * 1.15)
  lines.push(
    `<Placemark><name>True North (0 deg)</name><styleUrl>#jyNorth</styleUrl><LineString><coordinates>${originLatLon.lon.toFixed(6)},${originLatLon.lat.toFixed(6)},0 ${northEnd.lon.toFixed(6)},${northEnd.lat.toFixed(6)},0</coordinates></LineString><Point><coordinates>${northEnd.lon.toFixed(6)},${northEnd.lat.toFixed(6)},0</coordinates></Point></Placemark>`,
  )

  lines.push('<Folder><name>16 Vastu Zones</name>')
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i]
    const centerDeg = i * 22.5
    const edgeDeg = centerDeg - 11.25
    const rayEnd = polarLatLon(edgeDeg, radiusM)
    const labelPt = polarLatLon(centerDeg, radiusM * 0.72)
    lines.push(
      `<Placemark><name>${escapeXml(z.code)}</name><styleUrl>#jyZone</styleUrl>` +
        `<LineString><coordinates>${originLatLon.lon.toFixed(6)},${originLatLon.lat.toFixed(6)},0 ${rayEnd.lon.toFixed(6)},${rayEnd.lat.toFixed(6)},0</coordinates></LineString>` +
        `<Point><coordinates>${labelPt.lon.toFixed(6)},${labelPt.lat.toFixed(6)},0</coordinates></Point></Placemark>`,
    )
  }
  lines.push('</Folder>')

  lines.push('<Folder><name>32 Entrance Sectors</name>')
  for (let i = 0; i < entries.length; i++) {
    const ent = entries[i]
    const startDeg = 45 + i * 11.25
    const midDeg = startDeg + 5.625
    const rayEnd = polarLatLon(startDeg, radiusM * 1.05)
    const labelPt = polarLatLon(midDeg, radiusM * 0.94)
    lines.push(
      `<Placemark><name>${escapeXml(ent.code)}</name><styleUrl>#jyEntry</styleUrl>` +
        `<LineString><coordinates>${originLatLon.lon.toFixed(6)},${originLatLon.lat.toFixed(6)},0 ${rayEnd.lon.toFixed(6)},${rayEnd.lat.toFixed(6)},0</coordinates></LineString>` +
        `<Point><coordinates>${labelPt.lon.toFixed(6)},${labelPt.lat.toFixed(6)},0</coordinates></Point></Placemark>`,
    )
  }
  lines.push('</Folder>')

  for (let i = 0; i < property.rooms.length; i++) {
    const room = property.rooms[i]
    if (room.at == null) continue
    const check = checks[i]
    const label = room.name.trim() || activities[room.use]?.[0] || room.use
    const pt = typeof room.at === 'number'
      ? polarLatLon(room.at, radiusM * 0.65)
      : framePointToLatLon(room.at, geo, extraRotateDeg)
    const desc = check?.result ? `${check.result.zone.code} - ${check.result.verdict}` : ''
    lines.push(
      `<Placemark><name>${escapeXml(label)}</name><styleUrl>#jyRoom</styleUrl>` +
        (desc ? `<description>${escapeXml(desc)}</description>` : '') +
        `<Point><coordinates>${pt.lon.toFixed(6)},${pt.lat.toFixed(6)},0</coordinates></Point></Placemark>`,
    )
  }

  lines.push('</Document>', '</kml>')
  return lines.join('\n')
}

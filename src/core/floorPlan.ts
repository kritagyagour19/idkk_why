import { wrap } from './angles'
import { area, boundsOf, fullPlan, rectangle, type Bounds } from './coverage'
import { geoBoundarySvgPath } from './kml'
import { marker, validRoom, withShape } from './roomEdit'
import type { Placement, Point, Property } from './vastu'
import { newProperty } from './vastu'
import type { Lang } from '../data/terms'
import { activities, type Activity } from '../data/vastu'

export type PlotFacing = 'N' | 'E' | 'S' | 'W'
export type FloorTemplateId = 'empty' | '1bhk' | '2bhk' | '3bhk' | 'office'

export const PLOT_PRESETS = [
  { label: '20 × 40 ft', widthFt: 20, heightFt: 40 },
  { label: '30 × 40 ft', widthFt: 30, heightFt: 40 },
  { label: '30 × 50 ft', widthFt: 30, heightFt: 50 },
  { label: '40 × 60 ft', widthFt: 40, heightFt: 60 },
  { label: '50 × 80 ft', widthFt: 50, heightFt: 80 },
] as const

export const ROOM_PRESETS: readonly {
  use: Exclude<Activity, 'entrance'>
  widthFt: number
  heightFt: number
  industrial?: boolean
}[] = [
  { use: 'hall', widthFt: 16, heightFt: 13 },
  { use: 'bedroom', widthFt: 12, heightFt: 14 },
  { use: 'kitchen', widthFt: 10, heightFt: 9 },
  { use: 'toilet', widthFt: 5, heightFt: 7 },
  { use: 'puja', widthFt: 6, heightFt: 5 },
  { use: 'dining', widthFt: 11, heightFt: 10 },
  { use: 'study', widthFt: 10, heightFt: 10 },
  { use: 'drawing', widthFt: 14, heightFt: 12 },
  { use: 'guest', widthFt: 11, heightFt: 12 },
  { use: 'store', widthFt: 7, heightFt: 6 },
  { use: 'director', widthFt: 14, heightFt: 12, industrial: true },
  { use: 'accounts', widthFt: 12, heightFt: 10, industrial: true },
  { use: 'manager', widthFt: 12, heightFt: 10, industrial: true },
  { use: 'staff', widthFt: 16, heightFt: 14, industrial: true },
  { use: 'conference', widthFt: 16, heightFt: 12, industrial: true },
  { use: 'temple', widthFt: 6, heightFt: 6, industrial: true },
  { use: 'raw', widthFt: 20, heightFt: 16, industrial: true },
  { use: 'finished', widthFt: 20, heightFt: 16, industrial: true },
  { use: 'scrap', widthFt: 10, heightFt: 10, industrial: true },
]

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

function escXml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

export function plotDimensionsFt(
  p: Pick<Property, 'plan' | 'size' | 'geo' | 'aspect'>,
): { widthFt: number; heightFt: number } | null {
  if (p.plan === 'geo' && p.geo && p.geo.frameWidthFt > 0 && p.geo.frameHeightFt > 0) {
    return { widthFt: p.geo.frameWidthFt, heightFt: p.geo.frameHeightFt }
  }
  if (!p.size) return null
  const lFt = p.size.length / 12
  const wFt = p.size.width / 12
  if (!(lFt > 0 && wFt > 0)) return null
  const aRatio = lFt / wFt
  const bRatio = wFt / lFt
  return Math.abs(aRatio - p.aspect) <= Math.abs(bRatio - p.aspect)
    ? { widthFt: lFt, heightFt: wFt }
    : { widthFt: wFt, heightFt: lFt }
}

export function applyPlotDimensions(p: Property, widthFt: number, heightFt: number): Property {
  const w = Math.min(10000, Math.max(1, Number.isFinite(widthFt) ? widthFt : 30))
  const h = Math.min(10000, Math.max(1, Number.isFinite(heightFt) ? heightFt : 40))
  const length = Math.max(12, Math.min(120000, Math.round(w * 12)))
  const width = Math.max(12, Math.min(120000, Math.round(h * 12)))
  const aspect = Math.max(0.05, Math.min(20, (length / 12) / (width / 12)))
  return {
    ...p,
    aspect,
    size: { length, width },
  }
}

export function formatFeetInches(feet: number): string {
  const safe = Math.max(0, Number.isFinite(feet) ? feet : 0)
  const totalIn = Math.round(safe * 12)
  const ft = Math.floor(totalIn / 12)
  const inch = totalIn % 12
  return inch ? `${ft}'${inch}"` : `${ft}'`
}

export function snapPointToFootGrid(pt: Point, widthFt: number, heightFt: number, stepFt = 1): Point {
  const w = Math.max(1, widthFt)
  const h = Math.max(1, heightFt)
  const step = Math.max(0.25, stepFt)
  const sx = Math.round((pt.x * w) / step) * step
  const sy = Math.round((pt.y * h) / step) * step
  return {
    x: clamp01(sx / w),
    y: clamp01(sy / h),
  }
}

export function roomMetricsFt(
  outline: Point[],
  widthFt: number,
  heightFt: number,
): { widthFt: number; heightFt: number; areaSqFt: number; label: string } {
  const b = boundsOf(outline)
  const rw = Math.max(0, (b.right - b.left) * widthFt)
  const rh = Math.max(0, (b.bottom - b.top) * heightFt)
  const areaSqFt = area(outline) * widthFt * heightFt
  return {
    widthFt: rw,
    heightFt: rh,
    areaSqFt,
    label: `${formatFeetInches(rw)} × ${formatFeetInches(rh)}`,
  }
}

function overlaps(a: Bounds, b: Bounds): boolean {
  const eps = 0.008
  return !(
    a.right <= b.left + eps ||
    a.left >= b.right - eps ||
    a.bottom <= b.top + eps ||
    a.top >= b.bottom - eps
  )
}

export function addMeasuredRoom(
  p: Property,
  spec: {
    use: Exclude<Activity, 'entrance'>
    name?: string
    widthFt: number
    heightFt: number
    xFt?: number
    yFt?: number
  },
): { property: Property; index: number; overlapped: boolean } {
  const dims = plotDimensionsFt(p) ?? { widthFt: Math.max(20, Math.round(40 * p.aspect)), heightFt: 40 }
  const rw = Math.max(2, Math.min(dims.widthFt, spec.widthFt))
  const rh = Math.max(2, Math.min(dims.heightFt, spec.heightFt))
  const nw = Math.min(0.96, rw / dims.widthFt)
  const nh = Math.min(0.96, rh / dims.heightFt)
  const existing = p.rooms.filter((r) => r.outline).map((r) => boundsOf(r.outline!))

  let left = 0.02
  let top = 0.02
  let placed = false
  if (spec.xFt !== undefined && spec.yFt !== undefined) {
    left = clamp01(Math.min(1 - nw, spec.xFt / dims.widthFt))
    top = clamp01(Math.min(1 - nh, spec.yFt / dims.heightFt))
    const candidate: Bounds = { left, top, right: left + nw, bottom: top + nh }
    placed = !existing.some((b) => overlaps(candidate, b))
  } else {
    const step = 0.02
    for (let y = 0.02; y <= 1 - nh - 0.01 && !placed; y += step) {
      for (let x = 0.02; x <= 1 - nw - 0.01 && !placed; x += step) {
        const candidate: Bounds = { left: x, top: y, right: x + nw, bottom: y + nh }
        if (!existing.some((b) => overlaps(candidate, b))) {
          left = x
          top = y
          placed = true
        }
      }
    }
    if (!placed) {
      const k = p.rooms.length
      left = Math.min(1 - nw, ((k * 0.07) % Math.max(0.08, 1 - nw)))
      top = Math.min(1 - nh, ((k * 0.07) % Math.max(0.08, 1 - nh)))
    }
  }

  const outline = rectangle({ left, top, right: left + nw, bottom: top + nh })
  const room = withShape({ use: spec.use, name: spec.name?.trim() ?? '', at: null }, outline)
  return {
    property: { ...p, rooms: [...p.rooms, room] },
    index: p.rooms.length,
    overlapped: !placed,
  }
}

export function resizeRoomByFeet(
  p: Property,
  index: number,
  targetWidthFt: number,
  targetHeightFt: number,
): Property | null {
  const room = p.rooms[index]
  const dims = plotDimensionsFt(p)
  if (!room?.outline || !dims || !(targetWidthFt > 0) || !(targetHeightFt > 0)) return null

  const b = boundsOf(room.outline)
  const nw = Math.min(1, Math.max(2 / dims.widthFt, targetWidthFt / dims.widthFt))
  const nh = Math.min(1, Math.max(2 / dims.heightFt, targetHeightFt / dims.heightFt))
  const oldW = Math.max(1e-6, b.right - b.left)
  const oldH = Math.max(1e-6, b.bottom - b.top)
  const anchorX = Math.max(0, Math.min(b.left, 1 - nw))
  const anchorY = Math.max(0, Math.min(b.top, 1 - nh))

  const next = room.outline.map((q) => ({
    x: clamp01(anchorX + ((q.x - b.left) / oldW) * nw),
    y: clamp01(anchorY + ((q.y - b.top) / oldH) * nh),
  }))

  if (!validRoom(next)) return null
  const updated = withShape(room, next)
  return {
    ...p,
    rooms: p.rooms.map((r, i) => (i === index ? updated : r)),
  }
}

const COMPASS_8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const
export type CompassLabel = (typeof COMPASS_8)[number]

export function edgeCompassLabels(northDeg: number): {
  top: CompassLabel
  right: CompassLabel
  bottom: CompassLabel
  left: CompassLabel
} {
  const labelForEdge = (edgeDeg: number): CompassLabel =>
    COMPASS_8[Math.round(wrap(edgeDeg - northDeg) / 45) % 8]
  return {
    top: labelForEdge(0),
    right: labelForEdge(90),
    bottom: labelForEdge(180),
    left: labelForEdge(270),
  }
}

function edgeEntrancePoint(facing: PlotFacing, aspect: number): Point {
  const degByFacing: Record<PlotFacing, number> = {
    N: 354.375,
    E: 84.375,
    S: 174.375,
    W: 264.375,
  }
  const rad = (degByFacing[facing] * Math.PI) / 180
  const dx = Math.sin(rad) / Math.max(0.05, aspect)
  const dy = -Math.cos(rad)
  const t = Math.min(
    Math.abs(dx) > 1e-6 ? 0.49 / Math.abs(dx) : Infinity,
    Math.abs(dy) > 1e-6 ? 0.49 / Math.abs(dy) : Infinity,
  )
  return { x: clamp01(0.5 + dx * t), y: clamp01(0.5 + dy * t) }
}

type BoxSpec = {
  use: Exclude<Activity, 'entrance'>
  name?: [string, string]
  b: [number, number, number, number]
}

const TEMPLATE_LAYOUTS: Record<Exclude<FloorTemplateId, 'empty'>, BoxSpec[]> = {
  '1bhk': [
    { use: 'puja', b: [0.66, 0.02, 0.98, 0.28] },
    { use: 'hall', b: [0.3, 0.02, 0.64, 0.52] },
    { use: 'toilet', b: [0.02, 0.22, 0.28, 0.52] },
    { use: 'bedroom', name: ['Master Bedroom', 'मुख्य शयनकक्ष'], b: [0.02, 0.54, 0.48, 0.98] },
    { use: 'kitchen', b: [0.58, 0.54, 0.98, 0.98] },
  ],
  '2bhk': [
    { use: 'bedroom', name: ['NW Bedroom', 'उ.प. शयनकक्ष'], b: [0.02, 0.02, 0.36, 0.34] },
    { use: 'hall', b: [0.38, 0.02, 0.68, 0.52] },
    { use: 'puja', b: [0.7, 0.02, 0.98, 0.26] },
    { use: 'toilet', b: [0.02, 0.36, 0.26, 0.54] },
    { use: 'dining', b: [0.7, 0.28, 0.98, 0.56] },
    { use: 'bedroom', name: ['Master Bedroom', 'मुख्य शयनकक्ष'], b: [0.02, 0.56, 0.46, 0.98] },
    { use: 'kitchen', b: [0.6, 0.58, 0.98, 0.98] },
  ],
  '3bhk': [
    { use: 'bedroom', name: ['NW Bedroom', 'उ.प. शयनकक्ष'], b: [0.02, 0.02, 0.34, 0.32] },
    { use: 'hall', b: [0.36, 0.02, 0.68, 0.46] },
    { use: 'puja', b: [0.7, 0.02, 0.98, 0.24] },
    { use: 'study', b: [0.7, 0.26, 0.98, 0.5] },
    { use: 'toilet', b: [0.02, 0.34, 0.24, 0.52] },
    { use: 'guest', name: ['West Bedroom', 'पश्चिम शयनकक्ष'], b: [0.02, 0.54, 0.34, 0.74] },
    { use: 'dining', b: [0.36, 0.48, 0.6, 0.72] },
    { use: 'bedroom', name: ['Master Bedroom', 'मुख्य शयनकक्ष'], b: [0.02, 0.76, 0.46, 0.98] },
    { use: 'store', b: [0.48, 0.74, 0.64, 0.98] },
    { use: 'kitchen', b: [0.66, 0.56, 0.98, 0.98] },
  ],
  office: [
    { use: 'finished', b: [0.02, 0.02, 0.34, 0.32] },
    { use: 'accounts', b: [0.36, 0.02, 0.68, 0.36] },
    { use: 'temple', b: [0.7, 0.02, 0.98, 0.24] },
    { use: 'manager', b: [0.7, 0.26, 0.98, 0.54] },
    { use: 'conference', b: [0.02, 0.34, 0.34, 0.62] },
    { use: 'director', b: [0.02, 0.64, 0.42, 0.98] },
    { use: 'quarters', b: [0.64, 0.64, 0.98, 0.98] },
    { use: 'staff', b: [0.36, 0.38, 0.68, 0.62] },
  ],
}

export function buildTemplateFloorPlan(opts: {
  template: FloorTemplateId
  facing: PlotFacing
  widthFt: number
  heightFt: number
  name?: string
  client?: string
  industrial?: boolean
  hi?: boolean
}): Property {
  const base = applyPlotDimensions(
    newProperty(opts.name?.trim() || (opts.hi ? 'फ़्लोर मैप' : 'Floor Plan'), opts.client?.trim() ?? ''),
    opts.widthFt,
    opts.heightFt,
  )
  const useIndustrial = opts.template === 'office' || Boolean(opts.industrial)
  const entrance: Placement = {
    use: 'entrance',
    name: '',
    at: edgeEntrancePoint(opts.facing, base.aspect),
  }
  const boxes = opts.template === 'empty' ? [] : TEMPLATE_LAYOUTS[opts.template]
  const rooms: Placement[] = [
    entrance,
    ...boxes.map(({ use, name, b: [left, top, right, bottom] }) =>
      withShape(
        { use, name: name ? name[opts.hi ? 1 : 0] : '', at: null },
        rectangle({ left, top, right, bottom }),
      ),
    ),
  ]
  return {
    ...base,
    plan: 'blank',
    layout: { scope: 'building', building: { ...fullPlan }, plot: { ...fullPlan } },
    site: useIndustrial ? { industrial: true } : undefined,
    rooms,
  }
}

export function floorPlanSvgDocument(
  p: Property,
  lang: Lang,
  opts?: { showGrid?: boolean; title?: string },
): string {
  const { t } = lang
  const dims = plotDimensionsFt(p)
  const padX = 76
  const padTop = 94
  const padBottom = 64
  const canvasW = 760
  const canvasH = Math.max(320, Math.min(920, Math.round(canvasW / Math.max(0.25, Math.min(4, p.aspect)))))
  const totalW = canvasW + padX * 2
  const totalH = canvasH + padTop + padBottom
  const box = { x: padX, y: padTop, width: canvasW, height: canvasH }
  const edges = edgeCompassLabels(p.north)
  const title = escXml(opts?.title?.trim() || p.name || t('Vastu Floor Map', 'वास्तु फ़्लोर मैप'))
  const subtitle = dims
    ? `${formatFeetInches(dims.widthFt)} × ${formatFeetInches(dims.heightFt)} · ${Math.round(dims.widthFt * dims.heightFt).toLocaleString()} ft² · ${t('North', 'उत्तर')} ${Math.round(p.north)}°`
    : `${t('North', 'उत्तर')} ${Math.round(p.north)}°`

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">`,
    `<rect width="${totalW}" height="${totalH}" fill="#fcfaf6"/>`,
    `<text x="${padX}" y="40" font-family="system-ui,-apple-system,sans-serif" font-size="24" font-weight="700" fill="#2c1d3d">${title}</text>`,
    `<text x="${padX}" y="66" font-family="system-ui,-apple-system,sans-serif" font-size="14" fill="#635570">${escXml(subtitle)}</text>`,
    `<g transform="translate(${totalW - 58} 44) rotate(${p.north})">`,
    `<circle r="22" fill="#f5eefb" stroke="#6c4589" stroke-width="1.5"/>`,
    `<path d="M0 -15 L-7 6 L0 1 L7 6 Z" fill="#ae3a35"/>`,
    `<text y="-17" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#48236e">N</text>`,
    `</g>`,
    `<rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" fill="#ffffff" stroke="#48236e" stroke-width="3"/>`,
  ]

  if (opts?.showGrid && dims) {
    for (let ft = 1; ft < dims.widthFt; ft++) {
      const gx = box.x + (ft / dims.widthFt) * box.width
      const major = ft % 5 === 0
      parts.push(
        `<line x1="${gx.toFixed(1)}" y1="${box.y}" x2="${gx.toFixed(1)}" y2="${box.y + box.height}" stroke="${major ? '#dfd4ec' : '#f1ecf7'}" stroke-width="${major ? 1.2 : 0.7}"/>`,
      )
    }
    for (let ft = 1; ft < dims.heightFt; ft++) {
      const gy = box.y + (ft / dims.heightFt) * box.height
      const major = ft % 5 === 0
      parts.push(
        `<line x1="${box.x}" y1="${gy.toFixed(1)}" x2="${box.x + box.width}" y2="${gy.toFixed(1)}" stroke="${major ? '#dfd4ec' : '#f1ecf7'}" stroke-width="${major ? 1.2 : 0.7}"/>`,
      )
    }
  }

  const geoPath = p.plan === 'geo' ? geoBoundarySvgPath(p.geo, box) : null
  if (geoPath) {
    parts.push(`<path d="${geoPath}" fill="#fffdf7" fill-rule="evenodd" stroke="#4c2c6e" stroke-width="2.2"/>`)
  }

  parts.push(
    `<text x="${box.x + box.width / 2}" y="${box.y - 12}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#5d3387">${edges.top}</text>`,
    `<text x="${box.x + box.width / 2}" y="${box.y + box.height + 24}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#5d3387">${edges.bottom}</text>`,
    `<text x="${box.x - 16}" y="${box.y + box.height / 2}" text-anchor="end" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#5d3387">${edges.left}</text>`,
    `<text x="${box.x + box.width + 16}" y="${box.y + box.height / 2}" text-anchor="start" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#5d3387">${edges.right}</text>`,
  )

  p.rooms.forEach((r, idx) => {
    if (r.outline) {
      const pts = r.outline
        .map((q) => `${(box.x + q.x * box.width).toFixed(1)},${(box.y + q.y * box.height).toFixed(1)}`)
        .join(' ')
      const pos = r.at && typeof r.at === 'object' ? r.at : marker(r.outline)
      const cx = box.x + pos.x * box.width
      const cy = box.y + pos.y * box.height
      const label = escXml(r.name || t(...activities[r.use]))
      const m = dims ? roomMetricsFt(r.outline, dims.widthFt, dims.heightFt) : null
      parts.push(
        `<polygon points="${pts}" fill="#f1faf7" fill-opacity="0.72" stroke="#256f64" stroke-width="2.2"/>`,
        `<text x="${cx.toFixed(1)}" y="${(m ? cy - 6 : cy).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="13.5" font-weight="700" fill="#1e2230">${idx + 1}. ${label}</text>`,
      )
      if (m) {
        parts.push(
          `<text x="${cx.toFixed(1)}" y="${(cy + 12).toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="11.5" fill="#4f5866">${escXml(m.label)} · ${Math.round(m.areaSqFt)} ft²</text>`,
        )
      }
    }
  })

  const ent = p.rooms[0]
  if (ent?.at && typeof ent.at === 'object') {
    const ex = box.x + ent.at.x * box.width
    const ey = box.y + ent.at.y * box.height
    const entLabel = escXml(ent.name || t(...activities.entrance))
    parts.push(
      `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="13" fill="#236c56" stroke="#ffffff" stroke-width="2.5"/>`,
      `<text x="${ex.toFixed(1)}" y="${ey.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#ffffff">1</text>`,
      `<text x="${ex.toFixed(1)}" y="${(ey + (ent.at.y > 0.85 ? -20 : 22)).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#236c56">${entLabel}</text>`,
    )
  }

  const cx = box.x + p.center.x * box.width
  const cy = box.y + p.center.y * box.height
  parts.push(
    `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="#e5a931" stroke="#48236e" stroke-width="1.8"/>`,
    `<text x="${padX}" y="${totalH - 18}" font-family="system-ui,sans-serif" font-size="11.5" fill="#776d80">${escXml(t('Brahmasthan centre marked in gold. Generated locally by Jyoti.', 'सुनहरा बिंदु ब्रह्मस्थान केंद्र दर्शाता है। ज्योति द्वारा निर्मित।'))}</text>`,
    `</svg>`,
  )
  return parts.join('\n')
}

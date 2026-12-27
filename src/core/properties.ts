import { boundary, inBounds, validLayout } from './coverage'
import { contains } from './plan'
import { validOffice } from '../data/industry'
import { validSite } from './site'
import { activities } from '../data/vastu'
import { aaya, type GeoPlot, type Point, type Property } from './vastu'

export type SavedProperty = Property & { id: string }
const key = 'jyoti.properties.v1'
const within = (n: number, max: number) => Number.isFinite(n) && n >= 0 && n <= max
const point = (p: Point) => p && within(p.x, 1) && within(p.y, 1)
const pos = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0
const ring = (pts: unknown) =>
  Array.isArray(pts) && pts.length >= 3 && pts.length <= 5000 && pts.every(point)

function validGeo(g: GeoPlot, plan: Property['plan']) {
  if (!g || typeof g !== 'object' || Array.isArray(g)) return false
  if (
    !Number.isFinite(g.lat) ||
    g.lat < -90 ||
    g.lat > 90 ||
    !Number.isFinite(g.lon) ||
    g.lon < -180 ||
    g.lon > 180 ||
    !point(g.geoOrigin) ||
    !within(g.frameWidthFt, 1e8) ||
    !within(g.frameHeightFt, 1e8)
  )
    return false
  if (plan === 'geo' && (!pos(g.frameWidthFt) || !pos(g.frameHeightFt))) return false
  if (g.obbWidthFt !== undefined && !pos(g.obbWidthFt)) return false
  if (g.obbHeightFt !== undefined && !pos(g.obbHeightFt)) return false
  if (g.areaSqFt !== undefined && !pos(g.areaSqFt)) return false
  if (g.perimeterFt !== undefined && !pos(g.perimeterFt)) return false
  if (g.frontageDeg !== undefined && !within(g.frontageDeg, 360)) return false
  if (g.boundary !== undefined && !ring(g.boundary)) return false
  if (g.holes !== undefined && (!Array.isArray(g.holes) || !g.holes.every(ring))) return false
  return true
}

function validate(p: SavedProperty) {
  if (
    typeof p.id !== 'string' ||
    typeof p.name !== 'string' ||
    !p.name.trim() ||
    typeof p.client !== 'string' ||
    typeof p.note !== 'string' ||
    !within(p.north, 360) ||
    !point(p.center) ||
    !Number.isFinite(p.aspect) ||
    p.aspect <= 0 ||
    !['blank', 'illustration', 'local', 'geo'].includes(p.plan) ||
    !Array.isArray(p.rooms) ||
    p.rooms[0]?.use !== 'entrance' ||
    !p.rooms.every(
      (r, i) =>
        Object.hasOwn(activities, r.use) &&
        (r.outline === undefined ||
          (r.use !== 'entrance' &&
            Array.isArray(r.outline) &&
            r.outline.length >= 3 &&
            r.outline.length <= 320 &&
            r.outline.every(point) &&
            r.at !== null &&
            typeof r.at !== 'number' &&
            contains(r.outline, r.at))) &&
        (r.office === undefined || validOffice(r.use, r.office)) &&
        (!i || r.use !== 'entrance') &&
        typeof r.name === 'string' &&
        (r.at === null || (typeof r.at === 'number' ? within(r.at, 360) : point(r.at))),
    )
  )
    throw new Error('Invalid property')
  if (p.layout !== undefined && (!validLayout(p.layout) || !inBounds(boundary(p), p.center)))
    throw new Error('Invalid plan boundary')
  if (p.site !== undefined && !validSite(p.site)) throw new Error('Invalid site')
  if (p.geo !== undefined && !validGeo(p.geo, p.plan)) throw new Error('Invalid geo')
  if (p.size !== undefined) aaya(p.size)
}

export function properties(): SavedProperty[] {
  const list: SavedProperty[] = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(list)) throw new Error('Invalid property book')
  list.forEach(validate)
  return list
}

// Images never enter the records. A user can reopen a report and reattach
// the same plan without losing the original measurements or calibration.
export function saveProperty(p: Property, id?: string) {
  const records = properties()
  const record: SavedProperty = {
    id: id ?? crypto.randomUUID(),
    name: p.name,
    client: p.client,
    north: p.north,
    center: p.center,
    aspect: p.aspect,
    rooms: p.rooms,
    note: p.note,
    plan: p.plan,
    size: p.size,
    geo: p.geo,
    site: p.site,
    layout: p.layout,
  }
  validate(record)
  localStorage.setItem(key, JSON.stringify([record, ...records.filter((x) => x.id !== record.id)]))
  return record
}
export function removeProperty(id: string) {
  localStorage.setItem(key, JSON.stringify(properties().filter((x) => x.id !== id)))
}

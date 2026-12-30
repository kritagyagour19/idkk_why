import { describe, expect, it } from 'vitest'
import { area, boundary, inBounds, validLayout } from '../src/core/coverage'
import {
  PLOT_PRESETS,
  ROOM_PRESETS,
  addMeasuredRoom,
  applyPlotDimensions,
  buildTemplateFloorPlan,
  edgeCompassLabels,
  floorPlanSvgDocument,
  formatFeetInches,
  plotDimensionsFt,
  resizeRoomByFeet,
  roomMetricsFt,
  snapPointToFootGrid,
  type FloorTemplateId,
  type PlotFacing,
} from '../src/core/floorPlan'
import { contains } from '../src/core/plan'
import { validRoom } from '../src/core/roomEdit'
import { aaya, bearingOf, inspect, newProperty } from '../src/core/vastu'
import { language } from '../src/data/terms'

const en = language(false)
const hi = language(true)

describe('Scaled Floor Map Builder core engine', () => {
  it('resolves and applies plot dimensions with safe bounds matching aaya()', () => {
    expect(PLOT_PRESETS.length).toBeGreaterThanOrEqual(4)
    expect(ROOM_PRESETS.length).toBeGreaterThanOrEqual(8)

    const blank = newProperty('My Plot', 'Client')
    expect(plotDimensionsFt(blank)).toBeNull()

    const scaled = applyPlotDimensions(blank, 30, 50)
    expect(scaled.aspect).toBeCloseTo(30 / 50, 4)
    expect(scaled.size).toEqual({ length: 360, width: 600 })
    expect(plotDimensionsFt(scaled)).toEqual({ widthFt: 30, heightFt: 50 })
    expect(aaya(scaled.size!).area).toBe(1500)

    // Clamps extreme inputs cleanly so aaya() never throws
    const tiny = applyPlotDimensions(blank, 0, -5)
    expect(plotDimensionsFt(tiny)).toEqual({ widthFt: 1, heightFt: 1 })
    expect(() => aaya(tiny.size!)).not.toThrow()

    const huge = applyPlotDimensions(blank, 25000, 12000)
    expect(plotDimensionsFt(huge)).toEqual({ widthFt: 10000, heightFt: 10000 })
    expect(() => aaya(huge.size!)).not.toThrow()
  })

  it('snaps coordinates to 1-ft increments and formats feet/inches cleanly', () => {
    expect(formatFeetInches(12)).toBe("12'")
    expect(formatFeetInches(12.5)).toBe(`12'6"`)
    expect(formatFeetInches(9.99)).toBe("10'")

    const snapped = snapPointToFootGrid({ x: 10.3 / 30, y: 24.8 / 50 }, 30, 50, 1)
    expect(snapped.x * 30).toBeCloseTo(10, 6)
    expect(snapped.y * 50).toBeCloseTo(25, 6)

    const clamped = snapPointToFootGrid({ x: -0.2, y: 1.4 }, 30, 50, 1)
    expect(clamped).toEqual({ x: 0, y: 1 })
  })

  it('computes room width, height, and sq ft area, and adds & resizes rooms inside plot bounds', () => {
    let prop = applyPlotDimensions(newProperty('Measured Home', 'Client'), 40, 50)
    const added = addMeasuredRoom(prop, {
      use: 'kitchen',
      name: 'Main Kitchen',
      widthFt: 12,
      heightFt: 10,
      xFt: 28,
      yFt: 40,
    })
    prop = added.property
    expect(added.index).toBe(1)
    const room = prop.rooms[1]
    expect(room.use).toBe('kitchen')
    expect(room.name).toBe('Main Kitchen')
    expect(validRoom(room.outline!)).toBe(true)
    expect(typeof room.at).toBe('object')
    expect(contains(room.outline!, room.at as { x: number; y: number })).toBe(true)

    const metrics = roomMetricsFt(room.outline!, 40, 50)
    expect(metrics.widthFt).toBeCloseTo(12, 3)
    expect(metrics.heightFt).toBeCloseTo(10, 3)
    expect(metrics.areaSqFt).toBeCloseTo(120, 1)
    expect(metrics.label).toBe("12' × 10'")

    // Auto-place a second room without overflowing plot or duplicating same spot
    const second = addMeasuredRoom(prop, { use: 'bedroom', widthFt: 14, heightFt: 12 })
    expect(second.overlapped).toBe(false)
    expect(validRoom(second.property.rooms[2].outline!)).toBe(true)
    expect(second.property.rooms[2].outline).not.toEqual(room.outline)

    // Crowded full-grid plot reports overlapped: true cleanly rather than failing
    const giant = addMeasuredRoom(prop, { use: 'hall', widthFt: 38, heightFt: 48 })
    expect(giant.overlapped).toBe(true)
    expect(validRoom(giant.property.rooms[2].outline!)).toBe(true)

    // Resize first room cleanly even when requested width hits plot wall
    const resized = resizeRoomByFeet(prop, 1, 18, 12)
    expect(resized).not.toBeNull()
    const m2 = roomMetricsFt(resized!.rooms[1].outline!, 40, 50)
    expect(m2.widthFt).toBeCloseTo(18, 2)
    expect(m2.heightFt).toBeCloseTo(12, 2)
    expect(validRoom(resized!.rooms[1].outline!)).toBe(true)
    expect(resized!.rooms[1].outline!.every((pt) => pt.x >= 0 && pt.x <= 1 && pt.y >= 0 && pt.y <= 1)).toBe(true)
  })

  it('maps edge compass labels cleanly across North rotations matching bearingOf()', () => {
    expect(edgeCompassLabels(0)).toEqual({ top: 'N', right: 'E', bottom: 'S', left: 'W' })
    expect(edgeCompassLabels(90)).toEqual({ top: 'W', right: 'N', bottom: 'E', left: 'S' })
    expect(edgeCompassLabels(180)).toEqual({ top: 'S', right: 'W', bottom: 'N', left: 'E' })
    expect(edgeCompassLabels(270)).toEqual({ top: 'E', right: 'S', bottom: 'W', left: 'N' })
    expect(edgeCompassLabels(45)).toEqual({ top: 'NW', right: 'NE', bottom: 'SE', left: 'SW' })
  })

  it('builds valid non-overlapping templates for empty, 1bhk, 2bhk, 3bhk, and office across N/E/S/W', () => {
    const templates: FloorTemplateId[] = ['empty', '1bhk', '2bhk', '3bhk', 'office']
    const facings: PlotFacing[] = ['N', 'E', 'S', 'W']

    for (const template of templates) {
      for (const facing of facings) {
        const industrial = template === 'office'
        const prop = buildTemplateFloorPlan({
          template,
          facing,
          widthFt: 30,
          heightFt: 50,
          name: `${template}-${facing}`,
          client: 'Test Client',
          industrial,
        })
        expect(prop.size).toEqual({ length: 360, width: 600 })
        expect(prop.aspect).toBeCloseTo(0.6, 4)
        expect(validLayout(prop.layout!)).toBe(true)
        expect(inBounds(boundary(prop), prop.center)).toBe(true)
        expect(prop.rooms[0].use).toBe('entrance')

        const entBearing = bearingOf(prop.rooms[0].at, prop)!
        if (facing === 'N') expect(entBearing > 315 || entBearing <= 45).toBe(true)
        if (facing === 'E') expect(entBearing >= 45 && entBearing <= 135).toBe(true)
        if (facing === 'S') expect(entBearing >= 135 && entBearing <= 225).toBe(true)
        if (facing === 'W') expect(entBearing >= 225 && entBearing <= 315).toBe(true)

        const rooms = prop.rooms.slice(1)
        if (template === 'empty') expect(rooms).toHaveLength(0)
        else expect(rooms.length).toBeGreaterThanOrEqual(4)

        for (const r of rooms) {
          expect(validRoom(r.outline!)).toBe(true)
          expect(area(r.outline!)).toBeGreaterThan(0.01)
          expect(typeof r.at).toBe('object')
          expect(contains(r.outline!, r.at as { x: number; y: number })).toBe(true)
        }
        expect(() => inspect(prop)).not.toThrow()
      }
    }
  })

  it('exports crisp escaped SVG floor blueprint in English and Hindi, even when rooms or size are empty', () => {
    const built = buildTemplateFloorPlan({
      template: '2bhk',
      facing: 'E',
      widthFt: 40,
      heightFt: 60,
      name: 'Sharma & Sons <Plot>',
    })
    const svgEn = floorPlanSvgDocument(built, en, { showGrid: true })
    expect(svgEn.startsWith('<svg')).toBe(true)
    expect(svgEn).toContain('xmlns="http://www.w3.org/2000/svg"')
    expect(svgEn).toContain('Sharma &amp; Sons &lt;Plot&gt;')
    expect(svgEn).toContain('40&apos; × 60&apos;')
    expect(svgEn).toContain('Kitchen')
    expect(svgEn).toContain('Main entrance')

    const svgHi = floorPlanSvgDocument(built, hi, { showGrid: false })
    expect(svgHi).toContain('रसोई')
    expect(svgHi).toContain('मुख्य द्वार')

    const builtHi = buildTemplateFloorPlan({
      template: '2bhk',
      facing: 'N',
      widthFt: 30,
      heightFt: 50,
      hi: true,
    })
    expect(builtHi.rooms.some((r) => r.name === 'मुख्य शयनकक्ष')).toBe(true)

    const unscaledBlank = newProperty('Plain & Simple', '')
    const blankSvg = floorPlanSvgDocument(unscaledBlank, en)
    expect(blankSvg.startsWith('<svg')).toBe(true)
    expect(blankSvg).toContain('Plain &amp; Simple')
  })
})

import { describe, expect, it, beforeEach, vi } from 'vitest'
import { aaya, aayaFromArea, exampleHome, newProperty, type GeoPlot, type Property } from '../src/core/vastu'
import { validSite, type Site } from '../src/core/site'
import { properties, saveProperty } from '../src/core/properties'

function installStorage() {
  const map = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  })
}

describe('Task 1: core schemas, aayaFromArea and v1 persistence compatibility', () => {
  beforeEach(() => {
    installStorage()
  })

  it('computes Aaya and Vyaya directly from surveyed polygon area with direction null', () => {
    expect(aayaFromArea(2400)).toEqual({
      area: 2400,
      aaya: 0,
      vyaya: 0,
      number: null,
      direction: null,
    })
    expect(aayaFromArea(1215)).toEqual({
      area: 1215,
      aaya: 7,
      vyaya: 5,
      number: null,
      direction: null,
    })
    expect(aayaFromArea(12000000)).toEqual({
      area: 12000000,
      aaya: 0,
      vyaya: 0,
      number: null,
      direction: null,
    })
    expect(() => aayaFromArea(0)).toThrow(RangeError)
    expect(() => aayaFromArea(-5)).toThrow(RangeError)
    expect(() => aayaFromArea(Number.NaN)).toThrow(RangeError)
    // Existing rectangular formula remains untouched (40*32 = 1280 mod 8 = 0 -> 8 = NE)
    expect(aaya({ length: 40 * 12, width: 32 * 12 }).direction).toBe('NE')
  })

  it('validates extended SiteTests enums, arrays and tri-state readiness while preserving legacy sites', () => {
    const legacy: Site = {
      industrial: true,
      shape: 'ns',
      corners: { NE: 'cut', SW: 'extension' },
      fields: { BR: ['pillar', 'pit'] },
      gate: ['S3', 'S4'],
      slope: 'SW → NE',
      westCut: true,
    }
    expect(validSite(legacy)).toBe(true)

    const withTests: Site = {
      ...legacy,
      tests: {
        soilFill: 'overflow',
        waterRetention: 'partial',
        waterSpin: 'cw',
        smell: 'pleasant',
        excavationFinds: ['bricks', 'charcoal'],
        lampTest: 'steady_ne',
        prishthaBhumi: 'kurma',
        soilClass: 'brahmin_white',
        dowsingStatus: 'mild',
        stressSigns: ['cracks', 'emf_nearby'],
        vithiShoola: 'N_NE',
        basement: 'N_E_NE',
        surroundings: ['tall_N_E', 'dead_end'],
        readiness: {
          shilanyasLeveled: 'ok',
          boundariesVerified: 'issue',
          titleDocsChecked: 'ok',
        },
      },
    }
    expect(validSite(withTests)).toBe(true)
    expect(validSite({ tests: { soilFill: 'invalid' as never } })).toBe(false)
    expect(validSite({ tests: { readiness: { shilanyasLeveled: true as never } } })).toBe(false)
    expect(validSite({ tests: { unexpectedKey: 'x' } as never })).toBe(false)
  })

  it('round-trips plan:geo properties and accepts pre-Phase-3 saved v1 properties cleanly', () => {
    const legacy = {
      id: 'legacy-1',
      ...exampleHome(),
      name: 'Legacy Flat',
    }
    localStorage.setItem('jyoti.properties.v1', JSON.stringify([legacy]))
    expect(properties()).toHaveLength(1)
    expect(properties()[0].name).toBe('Legacy Flat')

    const geo: GeoPlot = {
      lat: 26.9124,
      lon: 75.7873,
      geoOrigin: { x: 0.5, y: 0.5 },
      frameWidthFt: 120,
      frameHeightFt: 80,
      obbWidthFt: 100,
      obbHeightFt: 60,
      areaSqFt: 6000,
      perimeterFt: 320,
      frontageDeg: 90,
      boundary: [
        { x: 0.1, y: 0.1 },
        { x: 0.9, y: 0.1 },
        { x: 0.9, y: 0.9 },
        { x: 0.1, y: 0.9 },
      ],
    }
    const prop: Property = {
      ...newProperty('Plot Geo Test', 'Kaveri'),
      plan: 'geo',
      aspect: 1.5,
      geo,
    }
    const saved = saveProperty(prop)
    const loaded = properties()
    expect(loaded.find((r) => r.id === saved.id)?.geo?.areaSqFt).toBe(6000)

    expect(() =>
      saveProperty({
        ...prop,
        geo: { ...geo, lat: 95 },
      }),
    ).toThrow()
    expect(() =>
      saveProperty({
        ...prop,
        geo: {
          ...geo,
          boundary: [
            { x: 0.1, y: 0.1 },
            { x: 1.2, y: 0.1 },
            { x: 0.5, y: 0.9 },
          ],
        },
      }),
    ).toThrow()
  })
})

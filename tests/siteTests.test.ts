import { describe, expect, it } from 'vitest'
import { evaluateSiteTests } from '../src/core/siteTests'
import { siteAdvice, type Site, type SiteTests } from '../src/core/site'
import { bhoomiVibhajanRings } from '../src/data/siteTests'
import { language } from '../src/data/terms'

const en = language(false)
const hi = language(true)

describe('Task 3: bilingual site tests data and evaluation engine', () => {
  it('exposes the 4 Bhoomi Vibhajan concentric mandala rings in EN and HI', () => {
    expect(bhoomiVibhajanRings).toHaveLength(4)
    for (const ring of bhoomiVibhajanRings) {
      expect(ring.name[0].length).toBeGreaterThan(2)
      expect(ring.name[1]).toMatch(/[ऀ-ॿ]/)
      expect(ring.padas).toBeGreaterThan(0)
      expect(ring.guidance[0].length).toBeGreaterThan(5)
      expect(ring.guidance[1]).toMatch(/[ऀ-ॿ]/)
    }
  })

  it('returns no findings when SiteTests is undefined or empty', () => {
    expect(evaluateSiteTests(undefined, en)).toEqual([])
    expect(evaluateSiteTests({}, en)).toEqual([])
    expect(evaluateSiteTests({}, hi)).toEqual([])
  })

  it('evaluates Bhumi Pariksha tests (soil fill, water retention, spin, smell, excavation, lamp)', () => {
    const good: SiteTests = {
      soilFill: 'overflow',
      waterRetention: 'full',
      waterSpin: 'cw',
      smell: 'pleasant',
      excavationFinds: ['clear'],
      lampTest: 'steady_ne',
    }
    const goodAdvice = evaluateSiteTests(good, en)
    expect(goodAdvice.length).toBe(6)
    expect(goodAdvice.every((a) => a.status === 'match')).toBe(true)

    const poor: SiteTests = {
      soilFill: 'less',
      waterRetention: 'empty',
      waterSpin: 'ccw',
      smell: 'foul',
      excavationFinds: ['bones', 'anthill'],
      lampTest: 'extinguishes',
    }
    const poorAdvice = evaluateSiteTests(poor, en)
    expect(poorAdvice.length).toBe(6)
    expect(poorAdvice.every((a) => a.status === 'review')).toBe(true)

    const hiAdvice = evaluateSiteTests(poor, hi)
    expect(hiAdvice).toHaveLength(6)
    expect(hiAdvice.every((a) => /[ऀ-ॿ]/.test(a.title) && /[ऀ-ॿ]/.test(a.detail) && a.source.length > 0)).toBe(true)
  })

  it('distinguishes auspicious vs adverse Vithi Shoola, Basement, Prishtha Bhumi, and Soil Class', () => {
    const goodSite = evaluateSiteTests(
      {
        vithiShoola: 'N_NE',
        basement: 'N_E_NE',
        prishthaBhumi: 'kurma',
        soilClass: 'brahmin_white',
      },
      en,
    )
    expect(goodSite).toHaveLength(4)
    expect(goodSite.every((a) => a.status === 'match')).toBe(true)

    const badSite = evaluateSiteTests(
      {
        vithiShoola: 'S_SW',
        basement: 'S_W_SW',
        prishthaBhumi: 'daitya',
        soilClass: 'marshy_saline',
      },
      en,
    )
    expect(badSite).toHaveLength(4)
    expect(badSite.every((a) => a.status === 'review')).toBe(true)

    const mixedSite = evaluateSiteTests(
      {
        basement: 'partial_other',
        soilClass: 'shudra_black',
      },
      en,
    )
    expect(mixedSite.every((a) => a.status === 'mixed')).toBe(true)
  })

  it('evaluates Geopathic stress, Surrounding flags, and tri-state Readiness checklists', () => {
    const res = evaluateSiteTests(
      {
        dowsingStatus: 'strong',
        stressSigns: ['cracks', 'emf_nearby', 'pet_avoidance'],
        surroundings: ['tall_N_E', 'power_pylon'],
        readiness: {
          shilanyasLeveled: 'ok',
          boundariesVerified: 'issue',
        },
      },
      en,
    )
    const keys = new Set(res.map((a) => a.key))
    expect(keys.has('test-dowsing')).toBe(true)
    expect(keys.has('test-stress-signs')).toBe(true)
    expect(keys.has('test-surroundings')).toBe(true)
    expect(keys.has('test-readiness')).toBe(true)
    expect(res.every((a) => a.status === 'review')).toBe(true)

    const okReady = evaluateSiteTests(
      {
        readiness: {
          shilanyasLeveled: 'ok',
          boundariesVerified: 'ok',
          titleDocsChecked: 'ok',
        },
      },
      hi,
    )
    expect(okReady).toHaveLength(1)
    expect(okReady[0].status).toBe('match')
  })

  it('integrates evaluateSiteTests into siteAdvice output cleanly', () => {
    const site: Site = {
      corners: { NE: 'cut' },
      tests: {
        vithiShoola: 'S_SW',
        basement: 'S_W_SW',
      },
    }
    const list = siteAdvice(site, en)
    expect(list.some((a) => a.key === 'test-vithi')).toBe(true)
    expect(list.some((a) => a.key === 'test-basement')).toBe(true)
    expect(list.some((a) => a.key === 'NE' && a.status === 'review')).toBe(true)
  })
})

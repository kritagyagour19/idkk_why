import { describe, expect, it } from 'vitest'
import { elementBridge, remediesFor } from '../src/core/remedies'
import { devtaRemedies, type ElementKey, essentialOils, remedyGuides, zoneRemedies } from '../src/data/remedies'
import { devtas } from '../src/data/site'
import { language } from '../src/data/terms'
import { elements, zones } from '../src/data/vastu'
import { newProperty, type Property } from '../src/core/vastu'

const en = language(false)
const hi = language(true)
const ELEMENT_IDS: ElementKey[] = ['water', 'air', 'fire', 'earth', 'space']

describe('Task 4: Non-structural Vastu remedies dataset and engine', () => {
  it('covers all 16 zones, all 45 Devtas, 10 Essential Oils, and 6 topic guides in EN and HI', () => {
    expect(Object.keys(zoneRemedies).sort()).toEqual(zones.map((z) => z.code).sort())
    for (const z of zones) {
      const zr = zoneRemedies[z.code]
      expect(zr.metal[0].length).toBeGreaterThan(2)
      expect(zr.metal[1]).toMatch(/[ऀ-ॿ]/)
      expect(zr.color[0].length).toBeGreaterThan(2)
      expect(zr.objects[0].length).toBeGreaterThan(2)
      expect(zr.objects[1]).toMatch(/[ऀ-ॿ]/)
      expect(zr.action[0].length).toBeGreaterThan(5)
      expect(zr.action[1]).toMatch(/[ऀ-ॿ]/)
    }

    expect(Object.keys(devtaRemedies).sort()).toEqual(devtas.map((d) => d.id).sort())
    for (const d of devtas) {
      const dr = devtaRemedies[d.id]
      expect(dr.treatment[0].length).toBeGreaterThan(2)
      expect(dr.treatment[1]).toMatch(/[ऀ-ॿ]/)
      expect(dr.symbol[0].length).toBeGreaterThan(1)
      expect(dr.dhatu[0].length).toBeGreaterThan(1)
    }

    expect(essentialOils).toHaveLength(10)
    expect(remedyGuides).toHaveLength(6)
    for (const guide of remedyGuides) {
      expect(guide.title[0].length).toBeGreaterThan(3)
      expect(guide.title[1]).toMatch(/[ऀ-ॿ]/)
      expect(guide.points.length).toBeGreaterThanOrEqual(3)
      for (const pt of guide.points) {
        expect(pt[0].length).toBeGreaterThan(8)
        expect(pt[1]).toMatch(/[ऀ-ॿ]/)
      }
    }
  })

  it('produces complete 5-element cycle bridge logic across all 10 pairs in EN and HI', () => {
    expect(elements).toBeDefined()
    for (let i = 0; i < ELEMENT_IDS.length; i++) {
      for (let j = i + 1; j < ELEMENT_IDS.length; j++) {
        const a = ELEMENT_IDS[i]
        const b = ELEMENT_IDS[j]
        const ab = elementBridge(a, b, en)
        const ba = elementBridge(b, a, en)
        const abHi = elementBridge(a, b, hi)
        expect(ab.summary.length).toBeGreaterThan(8)
        expect(ba.summary.length).toBeGreaterThan(8)
        expect(abHi.summary).toMatch(/[ऀ-ॿ]/)
      }
    }

    // Specific destructive clash: Fire (kitchen) inside Water zone (NE) -> Air (green/stainless steel) bridge
    const fireInWater = elementBridge('fire', 'water', en)
    expect(fireInWater.bridgeElement).toBe('air')
    expect(fireInWater.summary.toLowerCase()).toContain('green')

    // Earth destroys Water -> Space (white/iron) bridges
    const earthInWater = elementBridge('earth', 'water', en)
    expect(earthInWater.bridgeElement).toBe('space')
  })

  it('assigns Universal Oil to NE kitchen and Stopper Oil to non-NE defective kitchens', () => {
    const neHome: Property = {
      ...newProperty('NE Kitchen Test', 'A'),
      rooms: [{ use: 'kitchen', name: 'Main Kitchen', at: 45 }],
    }
    const nePlan = remediesFor(neHome, en)
    expect(nePlan.cards.some((c) => c.oils.some((o) => o.toLowerCase().includes('universal oil')))).toBe(true)

    const swHome: Property = {
      ...newProperty('SW Kitchen Test', 'B'),
      rooms: [{ use: 'kitchen', name: 'Kitchen', at: 225 }],
    }
    const swPlan = remediesFor(swHome, en)
    expect(swPlan.cards.some((c) => c.oils.some((o) => o.toLowerCase().includes('stopper oil')))).toBe(true)

    const nHome: Property = {
      ...newProperty('N Kitchen Test', 'N'),
      rooms: [{ use: 'kitchen', name: 'North Kitchen', at: 0 }],
    }
    const nPlan = remediesFor(nHome, en)
    expect(nPlan.cards.some((c) => c.oils.some((o) => o.toLowerCase().includes('stopper oil')))).toBe(true)

    const centerKitchen: Property = {
      ...newProperty('Center Kitchen', 'CK'),
      plan: 'illustration',
      rooms: [{ use: 'kitchen', name: 'Center Kitchen', at: { x: 0.5, y: 0.5 } }],
    }
    const ckPlan = remediesFor(centerKitchen, en)
    expect(ckPlan.cards.some((c) => c.oils.some((o) => o.toLowerCase().includes('center oil')))).toBe(true)
    expect(ckPlan.cards.some((c) => c.oils.some((o) => o.toLowerCase().includes('universal oil')))).toBe(true)
  })

  it('skips incompatible rooms, aligns Industrial temple to W/NE, deduplicates gates, and excludes readiness from oil remedies', () => {
    const prop: Property = {
      ...newProperty('Industrial + Site Remedy', 'C'),
      rooms: [
        { use: 'entrance', name: 'North-West Gate', at: 320 },
        { use: 'bedroom', name: 'Unused Sample Bedroom', at: 225 },
        { use: 'temple', name: 'Factory Temple', at: 180 },
      ],
      site: {
        industrial: true,
        gate: ['W8', 'N1'],
        corners: { NE: 'cut', SW: 'extension' },
        fields: { E3: 'toilet', BR: 'pillar', BH: 'wall' },
        tests: {
          vithiShoola: 'S_SW',
          basement: 'S_W_SW',
          dowsingStatus: 'strong',
          soilFill: 'less',
          surroundings: ['power_pylon'],
          readiness: { titleDocsChecked: 'issue' },
        },
      },
    }

    const planEn = remediesFor(prop, en)
    const planHi = remediesFor(prop, hi)
    expect(planEn.cards.some((c) => c.title.includes('Unused Sample Bedroom'))).toBe(false)
    const templeCard = planEn.cards.find((c) => c.key.includes('temple'))
    expect(templeCard).toBeDefined()
    expect(templeCard!.summary).toContain('West')
    expect(templeCard!.summary).toContain('NE')
    expect(planEn.cards.filter((c) => c.category === 'entrance')).toHaveLength(1)
    expect(planEn.cards.some((c) => c.key.includes('devta-BH'))).toBe(true)
    expect(planEn.cards.some((c) => c.key.includes('readiness'))).toBe(false)
    expect(planEn.cards.some((c) => c.key.includes('vithi'))).toBe(true)
    expect(planEn.cards.some((c) => c.key.includes('basement'))).toBe(true)
    expect(planHi.cards.length).toBe(planEn.cards.length)
    expect(planHi.cards.every((c) => /[ऀ-ॿ]/.test(c.title) && /[ऀ-ॿ]/.test(c.summary))).toBe(true)
  })
})

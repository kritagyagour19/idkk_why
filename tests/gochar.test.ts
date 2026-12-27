import { Body } from 'astronomy-engine'
import { describe, expect, it } from 'vitest'
import { clockAt, gochar, shiftDate, transitInstant } from '../src/core/gochar'
import { chart, kundli, rashis } from '../src/core/kundli'
import { transitLongitude } from '../src/core/sky'
import { transitSchedule } from '../src/core/transits'
import { calendarDate } from '../src/core/birth'

const place = { name: 'Jaipur', zone: 'Asia/Kolkata', latitude: 26.91962, longitude: 75.78781 }
const k = kundli({ name: 'Chart example', date: '1992-08-14', time: '10:35', place })
const date = new Date('2026-12-27T06:30:00Z')

describe('Gochar', () => {
  it('reproduces the natal D1 and Moon charts at the birth instant', () => {
    expect(gochar(k, place, k.instant, 'Transit').rows).toEqual(chart(k, 'D1'))
    expect(gochar(k, place, k.instant, 'Moon').rows).toEqual(chart(k, 'Moon').slice(1))
    expect(gochar(k, place, k.instant, 'Lagna').rows).toEqual(chart(k, 'D1').slice(1))
  })
  it('keeps all nine grahas when the reference house is empty', () => {
    const moon = gochar(k, place, date, 'Moon')
    const lagna = gochar(k, place, date, 'Lagna')
    expect(rashis[moon.root]).toBe('Aquarius')
    expect(rashis[lagna.root]).toBe('Virgo')
    expect(moon.rows.map((r) => r.house)).toEqual([11, 6, 7, 11, 7, 9, 2, 12, 6])
    expect(lagna.rows.map((r) => r.house)).toEqual([4, 11, 12, 4, 12, 2, 7, 5, 11])
    expect(moon.rows.map((r) => r.longitude)).toEqual(lagna.rows.map((r) => r.longitude))
    expect(moon.rows.map((r) => r.body)).toEqual([
      'Sun',
      'Moon',
      'Mars',
      'Mercury',
      'Jupiter',
      'Venus',
      'Saturn',
      'Rahu',
      'Ketu',
    ])
    expect(moon.rows[1]).toMatchObject({ body: 'Moon', star: 'Ashlesha', pada: 3 })
  })
  // Independent offline Lahiri / Moshier fixtures, in decimal degrees.
  it.each([
    [
      '2026-12-27T06:30Z',
      [251.26449, 116.32578, 134.97249, 248.13756, 122.45786, 204.61326, 343.93594, 298.85744, 118.85744],
      'Jupiter',
    ],
    [
      '2024-04-08T18:00Z',
      [355.19157, 354.98803, 318.84553, 0.61245, 24.84796, 340.23258, 320.25908, 351.45309, 171.45309],
      'Mercury',
    ],
    [
      '2027-08-30T21:00Z',
      [133.02312, 120.90843, 184.31682, 150.03268, 133.35097, 138.20612, 3.25171, 285.7894, 105.7894],
      'Saturn',
    ],
  ] as const)('checks all nine longitudes and motion at %s', (stamp, reference, retrograde) => {
    const { rows } = gochar(k, place, new Date(stamp), 'Moon')
    rows.forEach((r, i) => expect(Math.abs(r.longitude - reference[i])).toBeLessThan(0.01))
    expect(rows.filter((r) => r.retrograde).map((r) => r.body)).toEqual([retrograde, 'Rahu', 'Ketu'])
    expect(Math.abs(rows[7].longitude - rows[8].longitude)).toBeCloseTo(180, 9)
  })
  it('agrees with the transit calendar at a shared passage and reuses the same ephemeris', () => {
    const { simultaneous } = transitSchedule(
      { start: Date.UTC(2027, 7, 1), end: Date.UTC(2027, 8, 30) },
      { count: 12, index: 4 },
      false,
    )
    const w = simultaneous[0]
    const when = transitInstant(clockAt((w.start + w.end) / 2, place.zone), place.zone)
    if (!when.ok) throw new Error(when.issue)
    const { rows } = gochar(k, place, when.instant, 'Lagna')
    for (const body of [Body.Jupiter, Body.Sun, Body.Moon, Body.Saturn] as const) {
      const row = rows.find((r) => r.body === body)!
      expect(row.longitude).toBeCloseTo(transitLongitude(body, +when.instant), 10)
      if (body !== Body.Saturn) expect(rashis[row.sign]).toBe('Leo')
    }
  })
  it('uses observer coordinates only for the moving ascendant', () => {
    const a = gochar(k, place, date, 'Transit')
    const b = gochar(k, { ...place, longitude: place.longitude - 90 }, date, 'Transit')
    expect(a.root).not.toBe(b.root)
    expect(a.rows[0]).toMatchObject({ body: 'Lagna', house: 1 })
    expect(a.rows.slice(1).map((p) => p.longitude)).toEqual(b.rows.slice(1).map((p) => p.longitude))
    expect(gochar(k, place, date, 'Moon')).toEqual(gochar(k, { ...place, latitude: -45 }, date, 'Moon'))
  })
})

describe('Consultation clock', () => {
  it('round trips in the selected time zone, independent of the device zone', () => {
    expect(clockAt(+date, place.zone)).toMatchObject({ date: '2026-12-27', time: '12:00:00' })
    expect(transitInstant({ date: '2026-12-27', time: '12:00' }, place.zone)).toMatchObject({
      ok: true,
      instant: date,
      offset: '+05:30',
    })
    expect(clockAt(Date.parse('2026-12-31T23:56:32Z'), place.zone)).toMatchObject({
      date: '2027-01-01',
      time: '05:26:32',
    })
  })
  it('rejects skipped times and requires the occurrence when a clock repeats', () => {
    const zone = 'America/New_York'
    expect(transitInstant({ date: '2026-03-08', time: '02:30' }, zone)).toEqual({ ok: false, issue: 'gap' })
    expect(transitInstant({ date: '2026-11-01', time: '01:30' }, zone)).toEqual({
      ok: false,
      issue: 'overlap',
    })
    for (const stamp of ['2026-11-01T05:30Z', '2026-11-01T06:30Z']) {
      const instant = new Date(stamp)
      const clock = clockAt(+instant, zone)
      expect(clock.time).toBe('01:30:00')
      expect(transitInstant(clock, zone)).toMatchObject({ ok: true, instant, repeated: true })
    }
  })
  it('steps local calendar days and keeps the extended forecast range separate from birth dates', () => {
    expect(shiftDate('2028-03-01', -1)).toBe('2028-02-29')
    expect(shiftDate('2100-02-28', 1)).toBe('2100-03-01')
    expect(shiftDate('1900-01-01', -1)).toBeUndefined()
    expect(shiftDate('2219-12-31', 1)).toBeUndefined()
    expect(shiftDate('', 1)).toBeUndefined()
    expect(() => calendarDate('2100-01-01')).toThrow()
    expect(transitInstant({ date: '2110-01-02', time: '09:00' }, 'UTC').ok).toBe(true)
    expect(transitInstant({ date: '2025-02-29', time: '09:00' }, 'UTC')).toEqual({
      ok: false,
      issue: 'invalidDate',
    })
    expect(transitInstant({ date: '2026-02-28', time: '' }, 'UTC')).toEqual({
      ok: false,
      issue: 'invalidTime',
    })
  })
})

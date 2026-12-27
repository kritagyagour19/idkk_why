import { Temporal } from '@js-temporal/polyfill'
import { BirthIssue, calendarDate, resolveClock, type Client, type Place } from './birth.ts'
import { placements, signFor, type Kundli } from './kundli.ts'
import { skyAt } from './sky.ts'

export type Reference = 'Moon' | 'Lagna' | 'Transit'
export type TransitClock = { date: string; time: string; occurrence?: Client['occurrence'] }
// Cover the complete Dasha table even for a birth at the end of the input range.
export const transitLastYear = 2099 + 120

export function clockAt(ms: number, zone: string): TransitClock {
  const local = Temporal.Instant.fromEpochMilliseconds(Math.floor(ms)).toZonedDateTimeISO(zone)
  const earlier = local.toPlainDateTime().toZonedDateTime(zone, { disambiguation: 'earlier' })
  return {
    date: local.toPlainDate().toString(),
    time: local.toPlainTime().toString({ smallestUnit: 'second' }),
    occurrence: earlier.equals(local) ? 'earlier' : 'later',
  }
}
export function shiftDate(iso: string, days: number) {
  try {
    const date = calendarDate(iso, transitLastYear).add({ days })
    if (date.year >= 1900 && date.year <= transitLastYear) return date.toString()
  } catch {
    // A partially edited date cannot be stepped.
  }
}
export function transitInstant(clock: TransitClock, zone: string) {
  try {
    return {
      ok: true as const,
      ...resolveClock(calendarDate(clock.date, transitLastYear), clock.time, zone, clock.occurrence),
    }
  } catch (error) {
    if (error instanceof BirthIssue) return { ok: false as const, issue: error.code }
    throw error
  }
}

// Anchor the moving grahas to a fixed birth sign unless the practitioner
// specifically selects the ascendant at the consultation time and birthplace.
export function gochar(k: Kundli, place: Place, instant: Date, reference: Reference) {
  const { positions, ayanamsa } = skyAt(instant, place)
  const anchor = reference === 'Transit' ? positions[0] : k.positions[reference === 'Moon' ? 2 : 0]
  const root = signFor(anchor.longitude, 'D1')
  const rows = placements(reference === 'Transit' ? positions : positions.slice(1), root)
  return { rows, root, ayanamsa }
}

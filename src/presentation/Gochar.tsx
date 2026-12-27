import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, ChevronDown, Clock3 } from 'lucide-react'
import {
  clockAt,
  gochar,
  shiftDate,
  transitInstant,
  transitLastYear,
  type Reference,
  type TransitClock,
} from '../core/gochar'
import { chart, formatAngle, rashis, type Kundli } from '../core/kundli'
import type { Place } from '../core/birth'
import type { Lang } from '../data/terms'
import { Highlights } from './Artwork'
import { ChartReport, type ChartStyle } from './ChartReport'
import './gochar.css'

type Props = ChartStyle & { k: Kundli; place: Place; lang: Lang; initial?: number; onBack: () => void }

export function Gochar({ k, place, lang, initial, onBack, ...style }: Props) {
  const { t, dateLabel, timeLabel } = lang
  const { zone } = place
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])
  const [clock, setClock] = useState(() => clockAt(initial ?? Date.now(), zone))
  const [reference, anchor] = useState<Reference>('Moon')
  const moment = useMemo(() => transitInstant(clock, zone), [clock, zone])
  const sky = useMemo(
    () => (moment.ok ? gochar(k, place, moment.instant, reference) : null),
    [k, place, moment, reference],
  )
  const natal = chart(k, 'D1')
  const currentMoon = sky?.rows.find((row) => row.body === 'Moon')
  const ms = moment.ok ? moment.instant.getTime() : NaN
  const maha = k.periods.find((p) => p.start <= ms && ms < p.end)
  const sub = maha?.children.find((p) => p.start <= ms && ms < p.end)
  const options = {
    Moon: t('Birth Moon', 'जन्म चन्द्र'),
    Lagna: t('Birth Lagna', 'जन्म लग्न'),
    Transit: t('Transit Lagna', 'गोचर लग्न'),
  }
  const repeat = moment.ok ? moment.repeated : moment.issue === 'overlap'
  const errors = {
    invalidDate: t('Choose a valid date from 1900 to 2219.', '1900 से 2219 तक की सही तिथि चुनें।'),
    invalidTime: t('Enter a valid local time.', 'सही स्थानीय समय भरें।'),
    gap: t(
      'The clock skipped this time. Choose another local time.',
      'घड़ी बदलने से यह समय उपलब्ध नहीं है। कोई दूसरा समय चुनें।',
    ),
    overlap: t(
      'This time occurred twice. Choose the first or second occurrence.',
      'यह समय दो बार आया। पहला या दूसरा समय चुनें।',
    ),
    invalidPlace: t('Check the birthplace.', 'जन्म स्थान जाँचें।'),
    invalidZone: t('Check the birthplace time zone.', 'जन्म स्थान का समय क्षेत्र जाँचें।'),
  }
  const previous = shiftDate(clock.date, -1),
    next = shiftDate(clock.date, 1)
  function change(patch: Partial<TransitClock>) {
    setClock({ ...clock, occurrence: undefined, ...patch })
  }
  const when = moment.ok ? dateLabel(clock.date) + ' · ' + timeLabel(clock.time) : ''
  return (
    <div className="gochar">
      <div className="gc-toolbar">
        <div className="gc-title">
          <button type="button" className="text-btn" onClick={onBack}>
            <ArrowLeft size={16} />
            {initial === undefined
              ? t('Back to Kundli', 'कुंडली पर लौटें')
              : t('Back to transits', 'गोचर सूची पर लौटें')}
          </button>
          <h2 ref={title} tabIndex={-1}>
            {t('Gochar chart', 'गोचर कुंडली')}
          </h2>
        </div>
        <div className="gc-inputs">
          <div>
            <label htmlFor="gochar-date">{t('Transit date', 'गोचर तिथि')}</label>
            <div className="gc-days">
              <button
                disabled={!previous}
                aria-label={t('Previous day', 'पिछला दिन')}
                onClick={() => previous && change({ date: previous })}
              >
                <ChevronLeft size={17} />
              </button>
              <input
                id="gochar-date"
                type="date"
                min="1900-01-01"
                max={transitLastYear + '-12-31'}
                value={clock.date}
                required
                onChange={(e) => change({ date: e.target.value })}
              />
              <button
                disabled={!next}
                aria-label={t('Next day', 'अगला दिन')}
                onClick={() => next && change({ date: next })}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
          <label>
            {t('Local time', 'स्थानीय समय')}
            <input
              type="time"
              step="1"
              required
              value={clock.time}
              onChange={(e) => change({ time: e.target.value })}
            />
          </label>
          <button type="button" className="secondary" onClick={() => setClock(clockAt(Date.now(), zone))}>
            <Clock3 size={16} />
            {t('Now', 'अभी')}
          </button>
          <label>
            {t('Count houses from', 'भाव गणना का आधार')}
            <span className="picker">
              <select value={reference} onChange={(e) => anchor(e.target.value as Reference)}>
                {Object.entries(options).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </span>
          </label>
          {repeat && (
            <label>
              {t('Repeated clock time', 'दोहराया समय')}
              <select
                value={clock.occurrence ?? ''}
                onChange={(e) => change({ occurrence: e.target.value as TransitClock['occurrence'] })}
              >
                <option disabled value="">
                  {t('Choose occurrence', 'समय चुनें')}
                </option>
                <option value="earlier">{t('First occurrence', 'पहली बार')}</option>
                <option value="later">{t('Second occurrence', 'दूसरी बार')}</option>
              </select>
            </label>
          )}
        </div>
      </div>
      <div className="gc-instant" role="status">
        {moment.ok && <time dateTime={moment.instant.toISOString()}>{when}</time>}
        <span>
          {zone}
          {moment.ok ? ' (UTC' + moment.offset + ')' : ''}
        </span>
        {sky && (
          <span>
            {options[reference]} · {t(rashis[sky.root])}
            {reference === 'Transit' ? ' · ' + place.name : ''}
          </span>
        )}
      </div>
      {!moment.ok && (
        <p className="error" role="alert">
          {errors[moment.issue]}
        </p>
      )}
      {sky && currentMoon && (
        <>
          <Highlights
            items={[
              { label: options.Lagna, value: t(rashis[natal[0].sign]) },
              { label: options.Moon, value: t(rashis[natal[2].sign]) },
              { label: t('Transit Moon', 'गोचर चन्द्र'), value: t(rashis[currentMoon.sign]) },
              {
                label: t('Dasha / Antardasha', 'दशा / अन्तर्दशा'),
                value: maha && sub ? t(maha.lord) + ' / ' + t(sub.lord) : '—',
              },
            ]}
          />
          <ChartReport
            {...style}
            type="Gochar"
            lang={lang}
            rows={sky.rows}
            birth={natal}
            reference={sky.root}
          />
          <div className="settings">
            <p>
              {t('Approximate Lahiri ayanamsa', 'अनुमानित लाहिड़ी अयनांश')} {formatAngle(sky.ayanamsa)} ·{' '}
              {t('Whole signs', 'पूर्ण राशि भाव')} · {t('Mean Rahu and Ketu', 'माध्य राहु और केतु')}
            </p>
            <p>
              {t(
                'The smaller sign is the birth sign of each graha. The highlighted sign number marks house 1.',
                'छोटे अक्षरों में हर ग्रह की जन्म राशि है। रंगीन राशि अंक पहला भाव दर्शाता है।',
              )}{' '}
              {reference === 'Transit' &&
                t(
                  'The transit ascendant uses the birthplace coordinates.',
                  'गोचर लग्न जन्म स्थान के निर्देशांकों से निकाला गया है।',
                )}
            </p>
          </div>
        </>
      )}
    </div>
  )
}

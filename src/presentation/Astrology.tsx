import { useEffect, useMemo, useState, useRef, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import type { Client, Place } from '../core/birth'
import { chart, formatAngle, kendraYogas, kundli, rashis, type ChartType, type Kundli } from '../core/kundli'
import type { Period } from '../core/dasha'
import type { Lang } from '../data/terms'
import { Highlights } from './Artwork'
import { ChartReport, type ChartStyle } from './ChartReport'
import { Gochar } from './Gochar'
import { NatalDetails } from './NatalDetails'
import { AstrologyPredictions } from './Predictions'

const inPeriod = (p: Period, now: number) => p.start <= now && now < p.end

function Dasha({ k, lang, zone, now }: { k: Kundli; lang: Lang; zone: string; now: number }) {
  const { t, locale } = lang
  const formatter = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  function range(p: Period) {
    return (
      <>
        <span>{t(p.lord)}</span>
        <span className="now">
          {inPeriod(p, now) && <small className="tag">{t('Current', 'वर्तमान')}</small>}
        </span>
        <span>{formatter.format(p.start)}</span>
        <span>{formatter.format(p.end)}</span>
      </>
    )
  }
  return (
    <section className="panel dashas">
      <div className="section-heading">
        <h2>{t('Vimshottari Dasha', 'विंशोत्तरी दशा')}</h2>
      </div>
      <div className="period header-row">
        <span>{t('Mahadasha', 'महादशा')}</span>
        <span />
        {t('Starts', 'आरम्भ')}
        <span>{t('Ends', 'समाप्ति')}</span>
      </div>
      {k.periods.map((p) => (
        <details key={p.start}>
          <summary className={'period' + (inPeriod(p, now) ? ' current' : '')}>
            <ChevronRight />
            {range(p)}
          </summary>
          <div className="subperiods">
            <strong>{t('Antardasha', 'अन्तर्दशा')}</strong>
            {p.children.map((s) => (
              <div key={s.start} className="period">
                {range(s)}
              </div>
            ))}
          </div>
        </details>
      ))}
      <p className="small-note">
        {t(
          'Dates are approximate, shown from birth in the local birth time zone.',
          'अनुमानित तिथियाँ जन्म से, जन्म स्थान के समय में।',
        )}{' '}
        <span className="interactive-tip">
          {t('Expand a row for Antardasha.', 'अन्तर्दशा के लिए पंक्ति खोलें।')}
        </span>
      </p>
    </section>
  )
}

function Panchang({ k, lang }: { k: Kundli; lang: Lang }) {
  const { t } = lang
  const { paksha, tithi, yoga, karana } = k.panchang
  const moon = chart(k, 'D1')[2]
  const matches = kendraYogas(k)
  return (
    <section className="panel panchang">
      <div className="section-heading">
        <h2>{t('Birth Panchang', 'जन्म पंचांग')}</h2>
      </div>
      <dl className="facts">
        <div>
          <dt>{t('Tithi', 'तिथि')}</dt>
          <dd>
            {t(paksha)} {t(tithi)}
          </dd>
        </div>
        <div>
          <dt>{t('Vara', 'वार')}</dt>
          <dd>{k.vara ? t(k.vara) : t('Sunrise unavailable', 'सूर्योदय उपलब्ध नहीं')}</dd>
        </div>
        <div>
          <dt>{t('Nakshatra', 'नक्षत्र')}</dt>
          <dd>
            {t(moon.star)} · {t('Pada', 'चरण')} {moon.pada}
          </dd>
        </div>
        <div>
          <dt>{t('Yoga', 'योग')}</dt>
          <dd>{t(yoga)}</dd>
        </div>
        <div>
          <dt>{t('Karana', 'करण')}</dt>
          <dd>{t(karana)}</dd>
        </div>
      </dl>
      <h3>{t('Pancha Mahapurusha yogas', 'पंच महापुरुष योग')}</h3>
      {matches.length ? (
        matches.map((m) => (
          <p className="match" key={m.body}>
            <strong>{t(m.name)}</strong> · {t(m.body)} · {t(rashis[m.sign])} · {t('House', 'भाव')} {m.house}
          </p>
        ))
      ) : (
        <p className="small-note">{t('No matching placements.', 'कोई मेल नहीं मिला।')}</p>
      )}
      <p className="small-note">
        {t(
          'Checks Mars, Mercury, Jupiter, Venus and Saturn in an own or exaltation sign in houses 1, 4, 7 or 10.',
          'मंगल, बुध, गुरु, शुक्र और शनि की जाँच भाव 1, 4, 7 या 10 में स्वराशि या उच्च राशि के लिए होती है।',
        )}
      </p>
    </section>
  )
}

export function Astrology({
  client,
  lang,
  predictions,
}: {
  client: Client
  lang: Lang
  predictions: boolean
}) {
  const { t } = lang
  const k = useMemo(() => kundli(client), [client])
  const [type, setType] = useState<ChartType>('D1')
  const [southern, setSouthern] = useState(false)
  const [gochar, showGochar] = useState(false)
  // The Kundli action in Predictions returns to the last natal chart.
  useEffect(() => {
    if (predictions) showGochar(false)
  }, [predictions])
  const natal = chart(k, 'D1')
  const [asc, , moon] = natal
  const now = Date.now()
  const maha = k.periods.find((p) => inPeriod(p, now))
  const summary = (
    <Highlights
      items={[
        { label: t('Ascendant', 'लग्न'), value: t(rashis[asc.sign]) },
        { label: t('Moon sign', 'चन्द्र राशि'), value: t(rashis[moon.sign]) },
        { label: t('Nakshatra', 'नक्षत्र'), value: t(moon.star) },
        {
          label: predictions ? t('Current Mahadasha', 'वर्तमान महादशा') : t('Mahadasha', 'महादशा'),
          value: maha ? t(maha.lord) : '—',
        },
      ]}
    />
  )

  const style = { southern, setSouthern }
  const place = client.place!
  const clientKey = [k.instant.getTime(), place.zone, place.latitude, place.longitude].join('/')
  if (predictions) return <PredictionCharts key={clientKey} {...{ k, lang, place, style, summary }} />
  if (gochar)
    return (
      <Gochar key={clientKey} {...style} k={k} lang={lang} place={place} onBack={() => showGochar(false)} />
    )
  return (
    <>
      {summary}
      <ChartReport
        {...style}
        rows={chart(k, type)}
        lang={lang}
        type={type}
        choose={(next) => (next === 'Gochar' ? showGochar(true) : setType(next))}
      />
      <div className="reports lower">
        <Panchang k={k} lang={lang} />
        <Dasha k={k} lang={lang} zone={client.place!.zone} now={now} />
      </div>
      <div className="settings">
        <p>
          {t('Approximate Lahiri ayanamsa', 'अनुमानित लाहिड़ी अयनांश')} {formatAngle(k.ayanamsa)} ·{' '}
          {t('Whole signs', 'पूर्ण राशि भाव')} · {t('Mean Rahu and Ketu', 'माध्य राहु और केतु')} ·{' '}
          {t('365.25-day Dasha year', '365.25 दिन का दशा वर्ष')}
        </p>
        <p>
          {client.place!.zone} (UTC{k.offset}) · {client.place!.latitude}°, {client.place!.longitude}° ·{' '}
          {t(
            'Verify sensitive placements and period dates before advising clients.',
            'परामर्श से पहले संवेदनशील स्थितियों और दशा तिथियों की पुष्टि करें।',
          )}
        </p>
      </div>
      <NatalDetails key={k.instant.getTime()} client={client} rows={natal} lang={lang} />
    </>
  )
}

// Keep the calendar mounted so returning from a passage preserves its period,
// target, expanded date lists and the practitioner's place on the page.
function PredictionCharts({
  k,
  lang,
  place,
  style,
  summary,
}: {
  k: Kundli
  lang: Lang
  place: Place
  style: ChartStyle
  summary: ReactNode
}) {
  const [instant, preview] = useState<number>()
  const trigger = useRef<HTMLElement | null>(null)
  function view(ms: number) {
    trigger.current = document.activeElement as HTMLElement
    preview(ms)
  }
  function back() {
    preview(undefined)
    requestAnimationFrame(() => trigger.current?.focus())
  }
  return (
    <>
      {instant !== undefined && (
        <Gochar {...style} k={k} lang={lang} place={place} initial={instant} onBack={back} />
      )}
      <div hidden={instant !== undefined} className="gc-calendar-host">
        {instant === undefined && summary}
        <AstrologyPredictions lang={lang} k={k} zone={place.zone} onGochar={view} />
      </div>
    </>
  )
}

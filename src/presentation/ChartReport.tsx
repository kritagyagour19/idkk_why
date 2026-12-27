import { useState } from 'react'
import { ChevronDown, CircleHelp, Maximize2, TriangleAlert, Orbit } from 'lucide-react'
import {
  aspects,
  formatAngle,
  lords,
  rashis,
  signDignities,
  signTraits,
  type ChartType,
  type Placement,
} from '../core/kundli'
import { glyphs, type Lang } from '../data/terms'
import { GrahaIcon } from './Artwork'
import { Chart } from './Chart'
import { Modal } from './Modal'

type View = ChartType | 'Gochar'
export type ChartStyle = { southern: boolean; setSouthern: (value: boolean) => void }

function Positions({
  rows,
  lang,
  active,
  select,
  type,
  birth,
}: {
  rows: Placement[]
  lang: Lang
  active?: string
  select: (s?: string) => void
  type: View
  birth?: Placement[]
}) {
  const { t } = lang
  const p = rows.find((p) => p.body === active)
  const transit = type === 'Gochar'
  const showDegrees = type !== 'D9' && type !== 'D10'
  const original = birth?.find((row) => row.body === active)
  return (
    <section className="panel positions">
      <div className="section-heading">
        <h2>{transit ? t('Transit positions', 'गोचर ग्रह स्थिति') : t('Planetary positions', 'ग्रह स्थिति')}</h2>
        <span className="retro-legend">
          <span className="retro">R</span>
          {t('Retrograde', 'वक्री')}
        </span>
      </div>
      <table>
        <thead>
          <tr>
            <th>{t('Planet', 'ग्रह')}</th>
            <th>
              {t('Sign', 'राशि')}
              {transit && <small className="gc-birth">{t('At birth', 'जन्म राशि')}</small>}
            </th>
            {showDegrees ? (
              <>
                <th>{t('Degree', 'अंश')}</th>
                <th>
                  {t('Nakshatra', 'नक्षत्र')} <span>· {t('Pada', 'चरण')}</span>
                </th>
              </>
            ) : (
              <>
                <th>{t('Sign lord', 'राशि स्वामी')}</th>
                <th>{t('Aspects', 'दृष्टि')}</th>
              </>
            )}
            <th>{t('House', 'भाव')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.body}
              className={p === row ? 'selected' : ''}
              onClick={() => select(p === row ? undefined : row.body)}
            >
              <th scope="row">
                <button aria-pressed={p === row} title={t('Show placement details', 'ग्रह विवरण देखें')}>
                  <GrahaIcon body={row.body} />
                  {t(row.body)}
                  {row.retrograde && <sup className="retro">R</sup>}
                </button>
              </th>
              <td>
                {t(rashis[row.sign])}
                {birth && (
                  <small className="gc-birth">
                    {t(rashis[birth.find((b) => b.body === row.body)!.sign])}
                  </small>
                )}
              </td>
              {showDegrees ? (
                <>
                  <td>{formatAngle(row.longitude % 30)}</td>
                  <td>
                    {t(row.star)} <span>· {row.pada}</span>
                  </td>
                </>
              ) : (
                <>
                  <td>{t(lords[row.sign])}</td>
                  <td>{aspects(row).join(', ') || '—'}</td>
                </>
              )}
              <td>{row.house}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {p && (
        <div className="detail-row" role="status">
          <strong>{t(p.body)}</strong>
          {original && (
            <span>
              {t('At birth', 'जन्म के समय')} · {t(rashis[original.sign])} {formatAngle(original.longitude % 30)}{' '}
              · {t(original.star)} {original.pada}
            </span>
          )}
          <span>
            {t('Sign lord', 'राशि स्वामी')} · {t(lords[p.sign])}
          </span>
          <span>
            {transit ? t('Transit star lord', 'गोचर नक्षत्र स्वामी') : t('Natal star lord', 'जन्म नक्षत्र स्वामी')} ·{' '}
            {t(p.starLord)}
          </span>
          {showDegrees && (
            <span>
              {[signTraits(p.sign).element, signTraits(p.sign).mode, ...signDignities(p)]
                .map((x) => t(x))
                .join(' · ')}
            </span>
          )}
          {p.body !== 'Lagna' && (
            <span>
              {t('Aspects houses', 'दृष्टि भाव')} · {aspects(p).join(', ')}
            </span>
          )}
        </div>
      )}
    </section>
  )
}

function nearBoundary(degree: number, span: number) {
  return Math.abs(degree - Math.round(degree / span) * span) < 0.02
}

export function ChartReport({
  rows,
  lang,
  type,
  southern,
  setSouthern,
  choose,
  birth,
  reference,
}: ChartStyle & {
  rows: Placement[]
  lang: Lang
  type: View
  choose?: (view: View) => void
  birth?: Placement[]
  reference?: number
}) {
  const { t } = lang
  const [active, select] = useState<string>()
  const [expand, setExpand] = useState(false)
  const [help, setHelp] = useState(false)
  const transit = type === 'Gochar'
  const labels = {
    D1: t('Lagna (D1)', 'लग्न (D1)'),
    D9: t('Navamsha (D9)', 'नवांश (D9)'),
    D10: t('Dashamsha (D10)', 'दशमांश (D10)'),
    Moon: t('Moon chart', 'चन्द्र कुंडली'),
    Gochar: t('Gochar chart', 'गोचर कुंडली'),
  }
  const closeLabel = t('Close', 'बंद करें')
  const chartProps = { lang, rows, southern, active, reference }
  const diagramName =
    reference === undefined
      ? t('Kundli', 'जन्म कुंडली')
      : t('House 1', 'पहला भाव') + ' · ' + t(rashis[reference])
  const boundaries = rows.filter((p) => nearBoundary(p.longitude, type === 'D10' ? 3 : 360 / 108))
  return (
    <>
      <div className="reports">
        <section className="panel chart-panel">
          <div className="section-heading chart-heading">
            <h2>{diagramName}</h2>
            {choose && (
              <button type="button" className="text-btn gc-open" onClick={() => choose('Gochar')}>
                <Orbit size={16} />
                {t('Gochar', 'गोचर')}
              </button>
            )}
            <div className="chart-tools">
              {choose && (
                <div className="picker">
                  <select
                    aria-label={t('Chart type', 'कुंडली का प्रकार')}
                    value={type}
                    onChange={(e) => choose(e.target.value as View)}
                  >
                    {Object.entries(labels).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </div>
              )}
              <button
                className="icon-btn"
                onClick={() => setExpand(true)}
                aria-label={t('Expand chart', 'बड़ी कुंडली')}
              >
                <Maximize2 size={18} />
              </button>
            </div>
          </div>
          <Chart {...chartProps} />
          <div className="chart-foot">
            <div className="segmented">
              <button aria-pressed={!southern} onClick={() => setSouthern(false)}>
                {t('North Indian', 'उत्तर भारतीय')}
              </button>
              <button aria-pressed={southern} onClick={() => setSouthern(true)}>
                {t('South Indian', 'दक्षिण भारतीय')}
              </button>
            </div>
            <button className="text-btn" onClick={() => setHelp(true)}>
              <CircleHelp size={16} />
              {t('Chart key', 'संकेत')}
            </button>
          </div>
          <p className="print-only">
            {labels[type]} · {southern ? t('South Indian', 'दक्षिण भारतीय') : t('North Indian', 'उत्तर भारतीय')}
          </p>
        </section>
        <Positions {...{ rows, lang, active, select, type, birth }} />
      </div>
      {boundaries.length > 0 && (
        <p className="caution">
          <TriangleAlert size={17} />
          {t(
            'Verify placements within 0.02° of a sign or division boundary.',
            'राशि या अंश सीमा के 0.02° के भीतर की स्थिति जाँचें।',
          )}{' '}
          {boundaries.map((p) => t(p.body)).join(', ')}
        </p>
      )}
      {expand && (
        <Modal title={labels[type]} closeLabel={closeLabel} wide onClose={() => setExpand(false)}>
          <Chart {...chartProps} />
        </Modal>
      )}
      {help && (
        <Modal title={t('Chart key', 'संकेत')} closeLabel={closeLabel} onClose={() => setHelp(false)}>
          <p>
            {t(
              'Numbers identify signs, from 1 for Aries through 12 for Pisces. R means retrograde. Select a planet in the table to highlight its house.',
              'संख्या राशियों की है, मेष 1 से मीन 12 तक। R वक्री का संकेत है। भाव देखने के लिए तालिका में ग्रह चुनें।',
            )}
          </p>
          <p>
            {transit
              ? t(
                  'The highlighted sign number marks the first house. The planet labels show transits at the selected time.',
                  'रंगीन राशि अंक पहला भाव दिखाता है। ग्रह चुने गए समय के गोचर के हैं।',
                )
              : southern
                ? t(
                    'Signs run clockwise from Aries. Look for Asc to find the ascendant.',
                    'मेष से राशियाँ घड़ी की दिशा में हैं। ल से लग्न पहचानें।',
                  )
                : t(
                    'House 1 is at the top centre. Count houses counterclockwise.',
                    'पहला भाव ऊपर बीच में है। भाव वामावर्त गिनें।',
                  )}
          </p>
          <div className="key-list">
            {rows.map((p) => (
              <div key={p.body}>
                <GrahaIcon body={p.body} />
                <b>{glyphs[p.body][lang.hi ? 1 : 0]}</b>
                {t(p.body)}
              </div>
            ))}
          </div>
          <p className="small-note">
            {transit
              ? t(
                  'The smaller sign below each transit sign is the same planet’s birth sign. R marks retrograde motion.',
                  'गोचर राशि के नीचे उसी ग्रह की जन्म राशि है। R वक्री गति दिखाता है।',
                )
              : t(
                  'This reading uses 5th, 7th and 9th aspects for the lunar nodes. Degrees and Nakshatras always refer to birth longitudes.',
                  'राहु और केतु की दृष्टि 5, 7 और 9 मानी गई है। अंश और नक्षत्र जन्म के हैं।',
                )}
          </p>
        </Modal>
      )}
    </>
  )
}

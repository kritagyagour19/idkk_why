import type { ZoneArea } from '../core/kml'
import type { Lang } from '../data/terms'
import { elements, zones } from '../data/vastu'

type Props = {
  areas: ZoneArea[]
  areaSqFt?: number
  frontageDeg?: number
  lang: Lang
  printEnabled?: boolean
  onTogglePrint?: (enabled: boolean) => void
}

function bandLabel(band: ZoneArea['band'], { t }: Lang): string {
  if (band === 'low') return t('Low', 'कम')
  if (band === 'high') return t('Extended', 'अधिक')
  return t('Balanced', 'संतुलित')
}

export function ZoneBars({
  areas,
  areaSqFt,
  frontageDeg,
  lang,
  printEnabled = false,
  onTogglePrint,
}: Props) {
  const { t } = lang
  if (areas.length === 0) return null
  const maxPct = Math.max(12, ...areas.map((a) => a.percent))

  return (
    <section
      className={printEnabled ? 'vb-panel vb-print' : 'vb-panel'}
      aria-label={t('Bhoomi Vibhajan 16-zone area distribution', 'भूमि विभाजन 16-ज़ोन क्षेत्रफल वितरण')}
    >
      <div className="vb-head">
        <div>
          <h4>{t('Bhoomi Vibhajan · 16-Zone Area Bar', 'भूमि विभाजन · 16-ज़ोन क्षेत्रफल')}</h4>
          <p className="vb-sub">
            {areaSqFt !== undefined && (
              <span>
                {t('Surveyed area:', 'कुल क्षेत्रफल:')} <strong>{Math.round(areaSqFt).toLocaleString()}</strong>{' '}
                {t('sq ft', 'वर्ग फुट')}
              </span>
            )}
            {frontageDeg !== undefined && (
              <span>
                {' '}
                · {t('Road frontage:', 'सड़क मुख:')} <strong>{Math.round(frontageDeg)}°</strong>
              </span>
            )}
          </p>
        </div>
        {onTogglePrint && (
          <label className="vb-print-opt noprint">
            <input
              type="checkbox"
              checked={printEnabled}
              onChange={(e) => onTogglePrint(e.target.checked)}
            />
            {t('Include chart in print', 'प्रिंट में शामिल करें')}
          </label>
        )}
      </div>

      <p className="vb-legend">
        <span className="vb-pill balanced">{t('Balanced 4.5–8.5%', 'संतुलित 4.5–8.5%')}</span>
        <span className="vb-pill low">{t('Low < 4.5%', 'कम < 4.5%')}</span>
        <span className="vb-pill high">{t('Extended > 8.5%', 'अधिक > 8.5%')}</span>
      </p>

      <div className="vb-rows">
        {areas.map((item) => {
          const z = zones.find((x) => x.code === item.code)
          const el = z ? elements[z.element] : elements.space
          const widthPct = Math.max(2, (item.percent / maxPct) * 100)
          return (
            <div key={item.code} className="vb-row">
              <div className="vb-zone">
                <span className="vb-code" style={{ backgroundColor: el.tint, color: el.ink, borderColor: el.ink }}>
                  {item.code}
                </span>
                <span className="vb-name">{z ? t(...z.name) : item.code}</span>
              </div>
              <div className="vb-track" aria-hidden="true">
                <div
                  className={`vb-fill ${item.band}`}
                  style={{ width: `${widthPct.toFixed(1)}%` }}
                />
              </div>
              <div className="vb-stats">
                <span>{Math.round(item.areaSqFt).toLocaleString()} ft²</span>
                <span>{item.percent.toFixed(1)}%</span>
                <span className={`vb-badge ${item.band}`}>{bandLabel(item.band, lang)}</span>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

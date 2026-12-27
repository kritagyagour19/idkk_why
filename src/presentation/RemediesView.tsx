import { ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { remediesFor, type RemedyCard } from '../core/remedies'
import type { Property } from '../core/vastu'
import { devtaRemedies, essentialOils, remedyGuides, zoneRemedies } from '../data/remedies'
import { devtas } from '../data/site'
import type { Lang } from '../data/terms'
import { zones } from '../data/vastu'
import { Status } from './VastuReport'

type Props = {
  property: Property
  lang: Lang
  compact?: boolean
}

type Filter = 'all' | RemedyCard['category']

export function RemediesView({ property, lang, compact = false }: Props) {
  const { t } = lang
  const [filter, setFilter] = useState<Filter>('all')
  const [devtaQuery, setDevtaQuery] = useState('')
  const plan = useMemo(() => remediesFor(property, lang), [property, lang])

  const shownCards =
    filter === 'all' ? plan.cards : plan.cards.filter((c) => c.category === filter)

  const filteredDevtas = useMemo(() => {
    const q = devtaQuery.trim().toLowerCase()
    if (!q) return devtas
    return devtas.filter(
      (d) =>
        d.id.toLowerCase().includes(q) ||
        d.name[0].toLowerCase().includes(q) ||
        d.name[1].includes(q),
    )
  }, [devtaQuery])

  return (
    <div className={compact ? 'rem-compact' : 'rem-wrap'}>
      {!compact && (
        <div className="panel rem-header">
          <div className="vs-heading">
            <h2>{t('Non-Structural Vastu Remedies', 'बिना तोड़फोड़ वास्तु उपचार')}</h2>
            <span>
              {plan.cards.length} {t('active items', 'सक्रिय बिंदु')}
            </span>
          </div>
          <p className="small-note">
            {t(
              '5-Element color/metal balancing, essential oils, 45 Devta offerings, and symbol corrections without demolition.',
              'पंचतत्व रंग व धातु पट्टी संतुलन, वास्तु ऑयल, 45 देवता सामग्री और शुभ चिन्हों द्वारा बिना तोड़फोड़ सुधार।',
            )}
          </p>
          {plan.cards.length > 0 && (
            <div className="rem-filters noprint">
              {(
                [
                  ['all', ['All', 'सभी']],
                  ['room', ['Rooms', 'कक्ष']],
                  ['entrance', ['Entrances', 'द्वार']],
                  ['corner', ['Corners', 'कोण']],
                  ['devta', ['45 Devtas', '45 देवता']],
                  ['site', ['Site & Soil', 'भूमि परीक्षण']],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className="st-chip vs-touch"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                >
                  {t(label[0], label[1])}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {shownCards.length === 0 ? (
        <div className="panel rem-empty">
          <p>
            {t(
              'No defective placements or mismatches are currently active on this property. Maintain clean zone light, entrance order, and Brahmasthan openness.',
              'वर्तमान में कोई गंभीर दिशा-दोष या असंतुलन दर्ज नहीं है। ईशान की स्वच्छता, द्वार क्रम और ब्रह्मस्थान का खुलापन बनाए रखें।',
            )}
          </p>
        </div>
      ) : (
        <div className="rem-cards">
          {shownCards.map((card) => (
            <article key={card.key} className="panel rem-card">
              <div className="rem-card-head">
                <div>
                  {card.zoneCode && <span className="rem-zone-pill">{card.zoneCode}</span>}
                  <h4>{card.title}</h4>
                  <span className="rem-card-note">
                    {t('Non-structural traditional reference', 'बिना तोड़फोड़ पारंपरिक उपाय')}
                  </span>
                </div>
                <Status lang={lang} status={card.severity} />
              </div>
              <p className="rem-summary">{card.summary}</p>
              <dl className="rem-specs">
                {card.metalStrip && (
                  <div>
                    <dt>{t('Metal / Strip', 'धातु / पट्टी')}</dt>
                    <dd>{card.metalStrip}</dd>
                  </div>
                )}
                {card.colorStrip && (
                  <div>
                    <dt>{t('Colour Bridge', 'रंग सेतु')}</dt>
                    <dd>{card.colorStrip}</dd>
                  </div>
                )}
                {card.objects && (
                  <div>
                    <dt>{t('Objects / Symbols', 'प्रतीक व वस्तुएँ')}</dt>
                    <dd>{card.objects}</dd>
                  </div>
                )}
                {card.oils.length > 0 && (
                  <div>
                    <dt>{t('Vastu Oils', 'वास्तु ऑयल')}</dt>
                    <dd>{card.oils.join(' · ')}</dd>
                  </div>
                )}
              </dl>
            </article>
          ))}
        </div>
      )}

      {!compact && (
        <div className="rem-refs">
          <details className="panel rem-ref-box">
            <summary className="rem-summary-toggle">
              <span>{t('16-Zone Remedies & Elements Reference', '16 ज़ोन उपाय, धातु व रंग तालिका')}</span>
              <ChevronRight className="rem-chev" size={16} aria-hidden="true" />
            </summary>
            <div className="rem-table-wrap">
              <table className="rem-table">
                <thead>
                  <tr>
                    <th>{t('Zone', 'ज़ोन')}</th>
                    <th>{t('Metal', 'धातु')}</th>
                    <th>{t('Zonal / Support / Avoid', 'रंग व परहेज़')}</th>
                    <th>{t('Remedy Objects & Notes', 'उपयोगी वस्तुएँ व निर्देश')}</th>
                  </tr>
                </thead>
                <tbody>
                  {zones.map((z) => {
                    const zr = zoneRemedies[z.code]
                    return (
                      <tr key={z.code}>
                        <td>
                          <strong>{z.code}</strong>
                          <div>{t(...z.name)}</div>
                        </td>
                        <td>{t(...zr.metal)}</td>
                        <td>
                          {t(...zr.color)} · {t(...zr.supportiveColor)}
                          <div className="small-note">
                            {t('Avoid:', 'टालें:')} {t(...zr.antiColor)}
                          </div>
                        </td>
                        <td>
                          <div>{t(...zr.objects)}</div>
                          <div className="small-note">{t(...zr.action)}</div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </details>

          <details className="panel rem-ref-box">
            <summary className="rem-summary-toggle">
              <span>{t('10 Essential Vastu Oils Placement Guide', '10 वास्तु ऑयल लगाने की विधि')}</span>
              <ChevronRight className="rem-chev" size={16} aria-hidden="true" />
            </summary>
            <div className="rem-ref-grid">
              {essentialOils.map((oil) => (
                <div key={oil.id} className="rem-oil-card">
                  <strong>{t(...oil.name)}</strong>
                  <p>
                    <b>{t('Where:', 'स्थान:')}</b> {t(...oil.where)}
                  </p>
                  <p>
                    <b>{t('How:', 'विधि:')}</b> {t(...oil.placement)}
                  </p>
                  <p className="small-note">
                    <b>{t('Avoid:', 'सावधानी:')}</b> {t(...oil.avoid)}
                  </p>
                </div>
              ))}
            </div>
          </details>

          <details className="panel rem-ref-box">
            <summary className="rem-summary-toggle">
              <span>{t('45 Devta Fields Treatment Lookup', '45 देवता पद उपचार संदर्भ')}</span>
              <ChevronRight className="rem-chev" size={16} aria-hidden="true" />
            </summary>
            <div className="rem-devta-bar noprint">
              <input
                type="search"
                value={devtaQuery}
                onChange={(e) => setDevtaQuery(e.target.value)}
                placeholder={t('Search Devta code or name (e.g. N5, BR, Soma)…', 'देवता खोजें (जैसे N5, BR, सोम)…')}
              />
            </div>
            <div className="rem-devta-grid">
              {filteredDevtas.map((d) => {
                const dr = devtaRemedies[d.id]
                if (!dr) return null
                return (
                  <div key={d.id} className="rem-devta-card">
                    <strong>
                      {d.id} · {t(...d.name)}
                    </strong>
                    <p>{t(...dr.treatment)}</p>
                    <p className="small-note">
                      {t('Dhatu:', 'धातु:')} {t(...dr.dhatu)} · {t('Ratna:', 'रत्न:')} {t(...dr.ratna)}
                    </p>
                    <p className="small-note">
                      {t('Symbol:', 'प्रतीक:')} {t(...dr.symbol)} · {t('Offering:', 'सामग्री:')} {t(...dr.offering)}
                    </p>
                  </div>
                )
              })}
            </div>
          </details>

          <details className="panel rem-ref-box">
            <summary className="rem-summary-toggle">
              <span>
                {t(
                  'Practical Guides · Mirrors, Curtains, Symbols, Mandir, Parad & Flags',
                  'व्यावहारिक मार्गदर्शिका · दर्पण, पर्दे, चिन्ह, मंदिर, पारद व ध्वज',
                )}
              </span>
              <ChevronRight className="rem-chev" size={16} aria-hidden="true" />
            </summary>
            <div className="rem-guide-list">
              {remedyGuides.map((g) => (
                <div key={g.id} className="rem-guide-card">
                  <h4>{t(...g.title)}</h4>
                  <p className="small-note">{t(...g.summary)}</p>
                  <ul>
                    {g.points.map((pt, idx) => (
                      <li key={idx}>{t(...pt)}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        </div>
      )}
    </div>
  )
}

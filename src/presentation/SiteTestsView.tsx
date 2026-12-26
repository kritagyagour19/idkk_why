import { useMemo, useState } from 'react'
import { evaluateSiteTests } from '../core/siteTests'
import type { Site, SiteTests, SurroundingFlag, TriCheck } from '../core/site'
import {
  basementOptions,
  bhoomiVibhajanRings,
  dowsingStatusOptions,
  excavationFindOptions,
  lampTestOptions,
  prishthaBhumiOptions,
  readinessItems,
  siteTestSections,
  smellOptions,
  soilClassOptions,
  soilFillOptions,
  stressSignOptions,
  surroundingOptions,
  vithiShoolaOptions,
  waterRetentionOptions,
  waterSpinOptions,
  type Bi,
} from '../data/siteTests'
import type { Lang } from '../data/terms'
import { Status } from './VastuReport'

type Props = {
  site: Site
  lang: Lang
  change: (site: Site) => void
}

function updateTests(site: Site, patch: Partial<SiteTests>, change: (s: Site) => void) {
  const next: SiteTests = { ...site.tests, ...patch }
  for (const key of Object.keys(next) as (keyof SiteTests)[]) {
    const val = next[key]
    if (val === undefined || (Array.isArray(val) && val.length === 0)) {
      delete next[key]
    }
  }
  if (next.readiness && Object.values(next.readiness).every((v) => v === undefined)) {
    delete next.readiness
  }
  change({ ...site, tests: Object.keys(next).length ? next : undefined })
}

function toggleInList<T extends string>(list: T[] | undefined, value: T): T[] | undefined {
  const cur = list ?? []
  const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]
  return next.length ? next : undefined
}

function SelectRow<T extends string>({
  label,
  value,
  options,
  lang,
  onChange,
}: {
  label: Bi
  value: T | undefined
  options: { id: T; label: Bi }[]
  lang: Lang
  onChange: (val: T | undefined) => void
}) {
  const { t } = lang
  return (
    <label className="st-field">
      <span>{t(...label)}</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange((e.target.value || undefined) as T | undefined)}
      >
        <option value="">{t(...siteTestSections.notSet)}</option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {t(...opt.label)}
          </option>
        ))}
      </select>
    </label>
  )
}

export function SiteTestsView({ site, lang, change }: Props) {
  const { t } = lang
  const tests = site.tests ?? {}
  const [ringsOpen, setRingsOpen] = useState(false)
  const findings = useMemo(() => evaluateSiteTests(site.tests, lang), [site.tests, lang])

  const setField = <K extends keyof SiteTests>(key: K, val: SiteTests[K]) => {
    updateTests(site, { [key]: val }, change)
  }

  const setReadiness = (
    key: keyof NonNullable<SiteTests['readiness']>,
    val: TriCheck | undefined,
  ) => {
    const nextReady = { ...tests.readiness, [key]: val }
    updateTests(site, { readiness: nextReady }, change)
  }

  return (
    <div className="st-wrap">
      <div className="panel st-panel">
        <div className="vs-heading">
          <h3>{t(...siteTestSections.bhumiPariksha)}</h3>
          {findings.length > 0 && (
            <span className="st-count">
              {findings.length} {t('recorded', 'दर्ज')}
            </span>
          )}
        </div>
        <div className="st-grid">
          <SelectRow
            label={['Soil pit fill test', 'मिट्टी गड्ढा भराव']}
            value={tests.soilFill}
            options={soilFillOptions}
            lang={lang}
            onChange={(v) => setField('soilFill', v)}
          />
          <SelectRow
            label={['Overnight water pit', 'रात्रि जल परीक्षण']}
            value={tests.waterRetention}
            options={waterRetentionOptions}
            lang={lang}
            onChange={(v) => setField('waterRetention', v)}
          />
          <SelectRow
            label={['Water / flower spin', 'जल चक्र गति']}
            value={tests.waterSpin}
            options={waterSpinOptions}
            lang={lang}
            onChange={(v) => setField('waterSpin', v)}
          />
          <SelectRow
            label={['Soil aroma', 'मिट्टी की गंध']}
            value={tests.smell}
            options={smellOptions}
            lang={lang}
            onChange={(v) => setField('smell', v)}
          />
          <SelectRow
            label={['Four-wick ghee lamp', 'चौमुखी दीपक परीक्षा']}
            value={tests.lampTest}
            options={lampTestOptions}
            lang={lang}
            onChange={(v) => setField('lampTest', v)}
          />
        </div>
        <div className="st-checks">
          <span className="st-label">{t('Excavation finds (multi-select)', 'खुदाई में प्राप्त वस्तुएँ')}</span>
          <div className="st-chips">
            {excavationFindOptions.map((opt) => {
              const active = tests.excavationFinds?.includes(opt.id) ?? false
              return (
                <button
                  key={opt.id}
                  type="button"
                  className="st-chip vs-touch"
                  aria-pressed={active}
                  onClick={() => setField('excavationFinds', toggleInList(tests.excavationFinds, opt.id))}
                >
                  {t(...opt.label)}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="panel st-panel">
        <div className="vs-heading">
          <h3>{t(...siteTestSections.bhumiTypes)}</h3>
        </div>
        <div className="st-grid">
          <SelectRow
            label={['Prishtha Bhumi terrain', 'पृष्ठ भूमि बनावट']}
            value={tests.prishthaBhumi}
            options={prishthaBhumiOptions}
            lang={lang}
            onChange={(v) => setField('prishthaBhumi', v)}
          />
          <SelectRow
            label={['Soil class & colour', 'मिट्टी वर्ण व प्रकार']}
            value={tests.soilClass}
            options={soilClassOptions}
            lang={lang}
            onChange={(v) => setField('soilClass', v)}
          />
          <SelectRow
            label={['Vithi Shoola (road junction)', 'वीथी शूल (सड़क आघात)']}
            value={tests.vithiShoola}
            options={vithiShoolaOptions}
            lang={lang}
            onChange={(v) => setField('vithiShoola', v)}
          />
          <SelectRow
            label={['Basement extent', 'बेसमेंट / तलघर स्थिति']}
            value={tests.basement}
            options={basementOptions}
            lang={lang}
            onChange={(v) => setField('basement', v)}
          />
        </div>
      </div>

      <div className="panel st-panel">
        <div className="vs-heading">
          <h3>{t(...siteTestSections.geopathic)}</h3>
        </div>
        <div className="st-grid">
          <SelectRow
            label={['Dowsing / L-rod scan', 'डाउजिंग / एल-रॉड परीक्षण']}
            value={tests.dowsingStatus}
            options={dowsingStatusOptions}
            lang={lang}
            onChange={(v) => setField('dowsingStatus', v)}
          />
        </div>
        <div className="st-checks">
          <span className="st-label">{t('Observed stress indicators', 'तनाव के प्रत्यक्ष लक्षण')}</span>
          <div className="st-chips">
            {stressSignOptions.map((opt) => {
              const active = tests.stressSigns?.includes(opt.id) ?? false
              return (
                <button
                  key={opt.id}
                  type="button"
                  className="st-chip vs-touch"
                  aria-pressed={active}
                  onClick={() => setField('stressSigns', toggleInList(tests.stressSigns, opt.id))}
                >
                  {t(...opt.label)}
                </button>
              )
            })}
          </div>
        </div>

        <div className="st-checks">
          <span className="st-label">{t(...siteTestSections.surroundings)}</span>
          <div className="st-chips">
            {surroundingOptions.map((opt) => {
              const active = tests.surroundings?.includes(opt.id) ?? false
              return (
                <button
                  key={opt.id}
                  type="button"
                  className="st-chip vs-touch"
                  aria-pressed={active}
                  onClick={() =>
                    setField('surroundings', toggleInList<SurroundingFlag>(tests.surroundings, opt.id))
                  }
                >
                  {t(...opt.label)}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="panel st-panel">
        <div className="vs-heading">
          <h3>{t(...siteTestSections.readiness)}</h3>
        </div>
        <div className="st-readiness">
          {readinessItems.map((item) => {
            const cur = tests.readiness?.[item.id]
            return (
              <div key={item.id} className="st-ready-row">
                <span className="st-ready-label">{t(...item.label)}</span>
                <div className="st-tri">
                  <button
                    type="button"
                    className="vs-touch"
                    aria-pressed={cur === undefined}
                    onClick={() => setReadiness(item.id, undefined)}
                  >
                    {t('—', '—')}
                  </button>
                  <button
                    type="button"
                    className="vs-touch ok"
                    aria-pressed={cur === 'ok'}
                    onClick={() => setReadiness(item.id, 'ok')}
                  >
                    {t('OK', 'सही')}
                  </button>
                  <button
                    type="button"
                    className="vs-touch issue"
                    aria-pressed={cur === 'issue'}
                    onClick={() => setReadiness(item.id, 'issue')}
                  >
                    {t('Issue', 'दोष')}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="panel st-panel">
        <button
          type="button"
          className="text-btn vs-touch st-toggle"
          aria-expanded={ringsOpen}
          onClick={() => setRingsOpen((o) => !o)}
        >
          {t(...siteTestSections.vibhajan)} · {ringsOpen ? t('Hide', 'छिपाएँ') : t('Show', 'देखें')}
        </button>
        {ringsOpen && (
          <div className="st-rings">
            {bhoomiVibhajanRings.map((ring) => (
              <div key={ring.id} className="st-ring-row">
                <div>
                  <strong>{t(...ring.name)}</strong>
                  <span className="st-pada-count"> · {ring.padas} {t('padas', 'पद')}</span>
                </div>
                <p className="st-ring-role">{t(...ring.role)}</p>
                <p className="small-note">{t(...ring.guidance)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {findings.length > 0 && (
        <div className="panel st-panel">
          <div className="vs-heading">
            <h3>{t('Site Test Evaluation Summary', 'स्थल परीक्षण निष्कर्ष')}</h3>
          </div>
          <div className="st-findings">
            {findings.map((f) => (
              <div key={f.key} className="site-row">
                <div className="site-row-head">
                  <strong>{f.title}</strong>
                  <Status lang={lang} status={f.status} />
                </div>
                <p>{f.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

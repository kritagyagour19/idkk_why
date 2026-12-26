import {
  basementOptions,
  type Bi,
  dowsingStatusOptions,
  excavationFindOptions,
  lampTestOptions,
  prishthaBhumiOptions,
  readinessItems,
  smellOptions,
  soilClassOptions,
  soilFillOptions,
  stressSignOptions,
  surroundingOptions,
  vithiShoolaOptions,
  waterRetentionOptions,
  waterSpinOptions,
  type OptionRule,
} from '../data/siteTests'
import type { Lang } from '../data/terms'
import type { Verdict } from './vastu'
import type { Advice, SiteTests } from './site'

function evalSingle<T extends string>(
  value: T | undefined,
  options: OptionRule<T>[],
  key: string,
  sectionTitle: Bi,
  source: Bi,
  lang: Lang,
): Advice | null {
  if (!value) return null
  const rule = options.find((o) => o.id === value)
  if (!rule) return null
  const { t } = lang
  return {
    key,
    title: `${t(...sectionTitle)} · ${t(...rule.label)}`,
    status: rule.status,
    detail: t(...rule.detail),
    source: t(...source),
  }
}

export function evaluateSiteTests(tests: SiteTests | undefined, lang: Lang): Advice[] {
  if (!tests) return []
  const { t } = lang
  const list: Advice[] = []

  const singles: (Advice | null)[] = [
    evalSingle(tests.soilFill, soilFillOptions, 'test-soil-fill', ['Soil Pit Fill', 'मिट्टी गड्ढा परीक्षण'], ['Bhumi Pariksha', 'भूमि परीक्षण'], lang),
    evalSingle(tests.waterRetention, waterRetentionOptions, 'test-water-ret', ['Water Retention', 'जल धारण परीक्षण'], ['Bhumi Pariksha', 'भूमि परीक्षण'], lang),
    evalSingle(tests.waterSpin, waterSpinOptions, 'test-water-spin', ['Water Vortex', 'जल चक्र गति'], ['Bhumi Pariksha', 'भूमि परीक्षण'], lang),
    evalSingle(tests.smell, smellOptions, 'test-smell', ['Soil Aroma', 'मिट्टी गंध परीक्षण'], ['Bhumi Pariksha', 'भूमि परीक्षण'], lang),
    evalSingle(tests.lampTest, lampTestOptions, 'test-lamp', ['Four-Wick Lamp', 'चौमुखी दीपक परीक्षा'], ['Bhumi Pariksha', 'भूमि परीक्षण'], lang),
    evalSingle(tests.prishthaBhumi, prishthaBhumiOptions, 'test-prishtha', ['Prishtha Bhumi', 'पृष्ठ भूमि ढाल'], ['7 Types of Bhumi', 'भूमि प्रकार'], lang),
    evalSingle(tests.soilClass, soilClassOptions, 'test-soil-class', ['Soil Classification', 'मिट्टी वर्ण'], ['7 Types of Bhumi', 'भूमि प्रकार'], lang),
    evalSingle(tests.dowsingStatus, dowsingStatusOptions, 'test-dowsing', ['Dowsing Scan', 'डाउजिंग परीक्षण'], ['Dowsing & Stress', 'डाउजिंग व तनाव'], lang),
    evalSingle(tests.vithiShoola, vithiShoolaOptions, 'test-vithi', ['Vithi Shoola', 'वीथी शूल'], ['Road Junction', 'सड़क संधि'], lang),
    evalSingle(tests.basement, basementOptions, 'test-basement', ['Basement', 'बेसमेंट स्थिति'], ['Sub-grade Check', 'तलघर परीक्षण'], lang),
  ]

  for (const item of singles) {
    if (item) list.push(item)
  }

  if (tests.excavationFinds?.length) {
    const matched = tests.excavationFinds
      .map((id) => excavationFindOptions.find((o) => o.id === id))
      .filter((x): x is NonNullable<typeof x> => !!x)
    if (matched.length) {
      const hasReview = matched.some((m) => m.verdict === 'review')
      const hasMixed = matched.some((m) => m.verdict === 'mixed')
      const status: Verdict = hasReview ? 'review' : hasMixed ? 'mixed' : 'match'
      const labels = matched.map((m) => t(...m.label)).join(', ')
      const detail = hasReview
        ? t(
            'Organic or unstable sub-surface finds detected; remove contaminated earth, purify the pit, and backfill with fresh sand/earth.',
            'खुदाई में दोषपूर्ण या अस्थिर अंश मिले हैं; अशुद्ध परत हटाएँ, भूमि शुद्धिकरण करें और स्वच्छ मिट्टी/बालू भरें।',
          )
        : hasMixed
          ? t(
              'Old masonry fragments found; clear leftover foundations completely for uniform load distribution.',
              'पुराने निर्माण के अंश मिले हैं; एकसमान नींव के लिए पुराना मलबा पूर्णतः हटाएँ।',
            )
          : t('Clean excavation stratum verified.', 'खुदाई से स्वच्छ व शुद्ध मिट्टी प्राप्त हुई।')
      list.push({
        key: 'test-excavation',
        title: `${t('Excavation Finds', 'खुदाई सामग्री')} · ${labels}`,
        status,
        detail,
        source: t('Bhumi Pariksha', 'भूमि परीक्षण'),
      })
    }
  }

  if (tests.stressSigns?.length) {
    const matched = tests.stressSigns
      .map((id) => stressSignOptions.find((o) => o.id === id))
      .filter((x): x is NonNullable<typeof x> => !!x)
    if (matched.length) {
      const status: Verdict = matched.length >= 3 ? 'review' : 'mixed'
      list.push({
        key: 'test-stress-signs',
        title: `${t('Geopathic Stress Signs', 'जियोपैथिक तनाव लक्षण')} (${matched.length})`,
        status,
        detail:
          matched.map((m) => t(...m.label)).join(' · ') +
          ' — ' +
          t(
            'Reposition continuous sleeping/seating out of crossing nodes and apply copper/brass floor neutralizing remedies.',
            'निरंतर शयन व बैठने का स्थान तनाव बिंदु से हटाएँ और तांबा/पीतल व नमक से ऊर्जा संतुलन करें।',
          ),
        source: t('Geopathic Space Stress', 'जियोपैथिक तनाव'),
      })
    }
  }

  if (tests.surroundings?.length) {
    const matched = tests.surroundings
      .map((id) => surroundingOptions.find((o) => o.id === id))
      .filter((x): x is NonNullable<typeof x> => !!x)
    if (matched.length) {
      list.push({
        key: 'test-surroundings',
        title: `${t('Existing Surroundings', 'बाह्य वातावरण')} (${matched.length})`,
        status: 'review',
        detail: matched.map((m) => `${t(...m.label)}: ${t(...m.guidance)}`).join(' '),
        source: t('Existing Vastu', 'विद्यमान वास्तु'),
      })
    }
  }

  if (tests.readiness) {
    const checked = readinessItems.filter((r) => tests.readiness?.[r.id] !== undefined)
    if (checked.length) {
      const issues = checked.filter((r) => tests.readiness?.[r.id] === 'issue')
      if (issues.length) {
        list.push({
          key: 'test-readiness',
          title: `${t('Site Readiness', 'निर्माण तैयारी')} · ${issues.length} ${t('flagged', 'समीक्षा योग्य')}`,
          status: 'review',
          detail:
            t('Resolve before construction or final handover: ', 'निर्माण या अंतिम कार्य से पहले पूर्ण करें: ') +
            issues.map((r) => t(...r.label)).join(', ') +
            '.',
          source: t('Sanskar & Registry', 'संस्कार व रजिस्ट्री'),
        })
      } else {
        list.push({
          key: 'test-readiness',
          title: `${t('Site Readiness', 'निर्माण तैयारी')} · ${checked.length}/${readinessItems.length} ${t('verified', 'सत्यापित')}`,
          status: 'match',
          detail: t('All recorded pre-construction and boundary checks are clear.', 'दर्ज सभी सीमा, दस्तावेज़ व भूमि-तैयारी मानक स्पष्ट हैं।'),
          source: t('Sanskar & Registry', 'संस्कार व रजिस्ट्री'),
        })
      }
    }
  }

  return list
}

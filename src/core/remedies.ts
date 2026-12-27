import {
  devtaRemedies,
  type DevtaRemedy,
  type ElementKey,
  essentialOils,
  zoneRemedies,
  type ZoneRemedy,
} from '../data/remedies'
import type { TextPair } from '../data/readingText'
import { devtas } from '../data/site'
import type { Lang } from '../data/terms'
import { activities, elements, type Activity } from '../data/vastu'
import { gateCheck } from './site'
import { evaluateSiteTests } from './siteTests'
import { inspect, type Property } from './vastu'

export type ElementBridgeResult = {
  fromElement: ElementKey
  toElement: ElementKey
  relation: 'match' | 'supported' | 'drains' | 'destroys' | 'harms_zone'
  bridgeElement: ElementKey
  bridgeColor: string
  bridgeMetal: string
  summary: string
}

export type RemedyCard = {
  key: string
  category: 'room' | 'entrance' | 'devta' | 'site' | 'corner'
  severity: 'review' | 'mixed'
  title: string
  zoneCode?: string
  metalStrip?: string
  colorStrip?: string
  elementFix?: string
  objects?: string
  oils: string[]
  summary: string
}

export type RemedyPlan = {
  cards: RemedyCard[]
}

const CYCLE: ElementKey[] = ['water', 'air', 'fire', 'earth', 'space']

const ACTIVITY_ELEMENT: Record<Activity, ElementKey> = {
  entrance: 'air',
  kitchen: 'fire',
  bedroom: 'earth',
  toilet: 'earth',
  study: 'space',
  puja: 'water',
  dining: 'earth',
  hall: 'air',
  drawing: 'air',
  guest: 'space',
  store: 'earth',
  raw: 'earth',
  rawDoor: 'earth',
  finished: 'space',
  inward: 'water',
  dispatch: 'air',
  scrap: 'earth',
  quarters: 'air',
  accounts: 'earth',
  director: 'earth',
  manager: 'air',
  staff: 'space',
  conference: 'air',
  temple: 'water',
}

function pairText(p: TextPair, lang: Lang): string {
  return lang.t(p[0], p[1])
}

export function elementBridge(
  activityElem: ElementKey,
  zoneElem: ElementKey,
  lang: Lang,
): ElementBridgeResult {
  const { t } = lang
  const iRoom = CYCLE.indexOf(activityElem)
  const iZone = CYCLE.indexOf(zoneElem)
  const diff = (iRoom - iZone + 5) % 5

  const roomLabel = pairText(elements[activityElem].name, lang)
  const zoneLabel = pairText(elements[zoneElem].name, lang)

  if (diff === 0) {
    const bridge = elements[zoneElem]
    const color = pairText(bridge.color, lang)
    const metal = pairText(bridge.metal, lang)
    return {
      fromElement: activityElem,
      toElement: zoneElem,
      relation: 'match',
      bridgeElement: zoneElem,
      bridgeColor: color,
      bridgeMetal: metal,
      summary: t(
        `${roomLabel} activity shares ${zoneLabel} zone nature; keep ${color} tones and ${metal} accents clean without over-crowding.`,
        `${roomLabel} गतिविधि और ${zoneLabel} ज़ोन एक समान हैं; संतुलित ${color} रंग और ${metal} स्पर्श से क्षेत्र को हल्का रखें।`,
      ),
    }
  }

  if (diff === 1) {
    const bridge = elements[zoneElem]
    const color = pairText(bridge.color, lang)
    const metal = pairText(bridge.metal, lang)
    return {
      fromElement: activityElem,
      toElement: zoneElem,
      relation: 'supported',
      bridgeElement: zoneElem,
      bridgeColor: color,
      bridgeMetal: metal,
      summary: t(
        `${zoneLabel} zone naturally nourishes ${roomLabel}; harmonize cleanly with ${color} & ${metal}.`,
        `${zoneLabel} तत्व स्वतः ${roomLabel} को पोषित करता है; ${color} रंग व ${metal} से संतुलन बढ़ाएँ।`,
      ),
    }
  }

  if (diff === 4) {
    const motherKey = CYCLE[(iRoom + 4) % 5]
    const bridge = elements[motherKey]
    const color = pairText(bridge.color, lang)
    const metal = pairText(bridge.metal, lang)
    const motherLabel = pairText(bridge.name, lang)
    return {
      fromElement: activityElem,
      toElement: zoneElem,
      relation: 'drains',
      bridgeElement: motherKey,
      bridgeColor: color,
      bridgeMetal: metal,
      summary: t(
        `${roomLabel} expends into ${zoneLabel}; feed ${roomLabel} using ${motherLabel} (${color} / ${metal}) so vitality stays steady.`,
        `${roomLabel} ऊर्जा ${zoneLabel} में प्रवाहित होती है; शक्ति बनाए रखने हेतु ${motherLabel} (${color} / ${metal}) का सेतु जोड़ें।`,
      ),
    }
  }

  // Destructive conflicts (diff === 2: zone destroys activity; diff === 3: activity destroys zone)
  const bridgeKey = diff === 2 ? CYCLE[(iZone + 1) % 5] : CYCLE[(iRoom + 1) % 5]
  const bridge = elements[bridgeKey]
  const color = pairText(bridge.color, lang)
  const metal = pairText(bridge.metal, lang)
  const bridgeLabel = pairText(bridge.name, lang)

  return {
    fromElement: activityElem,
    toElement: zoneElem,
    relation: diff === 2 ? 'destroys' : 'harms_zone',
    bridgeElement: bridgeKey,
    bridgeColor: color,
    bridgeMetal: metal,
    summary:
      diff === 2
        ? t(
            `${zoneLabel} weakens ${roomLabel}. Insert ${bridgeLabel} (${color} stone/tint & ${metal}) beneath/around the fixture to convert conflict into creative flow.`,
            `${zoneLabel} तत्व ${roomLabel} को बाधित करता है। टकराव शांत करने हेतु ${bridgeLabel} (${color} पत्थर/रंग व ${metal}) का सेतु उपयोग करें।`,
          )
        : t(
            `${roomLabel} clashes with ${zoneLabel}. Introduce ${bridgeLabel} (${color} & ${metal}) as the mediating element rather than harsh demolition.`,
            `${roomLabel} गतिविधि ${zoneLabel} ज़ोन से टकराती है। तोड़फोड़ के बजाय मध्यस्थ ${bridgeLabel} (${color} व ${metal}) स्थापित करें।`,
          ),
  }
}

function oilName(id: string, lang: Lang): string {
  const found = essentialOils.find((o) => o.id === id)
  return found ? pairText(found.name, lang) : id
}

const PROBLEM_LABELS: Record<string, TextPair> = {
  toilet: ['Toilet', 'शौचालय'],
  pillar: ['Pillar / Column', 'स्तंभ / खंभा'],
  pit: ['Pit / Tank', 'गड्ढा / टैंक'],
  store: ['Heavy Storage', 'भारी भंडार'],
  kitchen: ['Kitchen / Fire', 'रसोई / अग्नि'],
  sewer: ['Sewer / Drain', 'सीवर / नाली'],
  heavy: ['Heavy Weight', 'अति भार'],
  bin: ['Dustbin / Waste', 'कूड़ेदान'],
  wall: ['Solid Wall', 'ठोस दीवार'],
  tank: ['Water Tank', 'जल टंकी'],
  door: ['Door / Opening', 'द्वार'],
  sleep: ['Sleeping', 'शयन'],
  cut: ['Cut', 'कटाव'],
  extension: ['Extension', 'विस्तार'],
  water: ['Water Feature', 'जल तत्व'],
  tools: ['Tools', 'औज़ार'],
  sewing: ['Sewing Machine', 'सिलाई मशीन'],
  mirror: ['Mirror', 'दर्पण'],
  shoes: ['Shoe Rack', 'जूते की रैक'],
  washer: ['Washing Machine', 'वॉशिंग मशीन'],
  red: ['Red Colour', 'लाल रंग'],
  blue: ['Blue Colour', 'नीला रंग'],
  yellow: ['Yellow Colour', 'पीला रंग'],
  black: ['Black Colour', 'काला रंग'],
}

function devtaCardTitle(id: string, obsList: string[], lang: Lang): string {
  const d = devtas.find((x) => x.id === id)
  const dLabel = d ? `${d.id} · ${lang.t(d.name[0], d.name[1])}` : id
  const problems = obsList
    .map((p) => (PROBLEM_LABELS[p] ? pairText(PROBLEM_LABELS[p], lang) : p))
    .join(', ')
  return `${dLabel} (${problems})`
}

function buildDevtaRemedyCard(id: string, dr: DevtaRemedy, obsList: string[], lang: Lang): RemedyCard {
  const { t } = lang
  return {
    key: `remedy-devta-${id}-${obsList.join('/')}`,
    category: 'devta',
    severity: 'review',
    title: devtaCardTitle(id, obsList, lang),
    metalStrip: pairText(dr.dhatu, lang),
    colorStrip: pairText(dr.color, lang),
    objects: `${pairText(dr.symbol, lang)} · ${pairText(dr.vanaspati, lang)}`,
    oils: obsList.includes('toilet')
      ? [oilName('toilet', lang), oilName('universal', lang)]
      : [oilName('center', lang)],
    summary: `${t('Remedy focus:', 'उपचार निर्देश:')} ${pairText(dr.treatment, lang)}. ${t('Offerings / Ratna:', 'सामग्री / रत्न:')} ${pairText(dr.offering, lang)} (${pairText(dr.ratna, lang)}).`,
  }
}

export function remediesFor(property: Property, lang: Lang): RemedyPlan {
  const { t } = lang
  const cards: RemedyCard[] = []
  const checks = inspect(property)
  const industrial = Boolean(property.site?.industrial)

  const hasIndustrialGate = industrial && Boolean(property.site?.gate?.length)

  // 1. Room & Activity Mismatches
  checks.forEach((chk, index) => {
    if (chk.incompatible) return
    const r = chk.result

    // Kitchen at Center / Brahmasthan (bearing === null while at !== null)
    if (!r && chk.room.at !== null && chk.room.use === 'kitchen') {
      const roomName = chk.room.name.trim() || pairText(activities.kitchen, lang)
      cards.push({
        key: `remedy-room-${index}-kitchen-center`,
        category: 'room',
        severity: 'review',
        zoneCode: 'BR',
        title: `${roomName} · BR (${t('Brahmasthan Center', 'ब्रह्मस्थान केंद्र')})`,
        metalStrip: pairText(zoneRemedies.NE.metal, lang),
        colorStrip: pairText(devtaRemedies.BR.color, lang),
        oils: [
          `${oilName('universal', lang)} (${t('floor near stove', 'चूल्हे के पास फर्श पर')})`,
          `${oilName('center', lang)} (${t('outer kitchen perimeter facing center', 'रसोई के बाहरी केंद्र पक्ष पर')})`,
          `${oilName('toilet', lang)} (${t('under kitchen sink', 'सिंक के नीचे')})`,
        ],
        summary: t(
          'Kitchen encroaching the Brahmasthan center disturbs five-element equilibrium; keep the hob bright, apply Universal Oil beside the burner & Center Oil outside the wall toward Brahmasthan, and place Toilet Oil under the sink.',
          'ब्रह्मस्थान में रसोई पाँच तत्वों का संतुलन प्रभावित करती है; चूल्हे के पास फर्श पर यूनिवर्सल ऑयल, केंद्र की दीवार पर सेंटर ऑयल व सिंक के नीचे टॉयलेट ऑयल लगाएँ।',
        ),
      })
      return
    }
    if (!r) return
    const verdict = r.verdict
    if (verdict !== 'review' && verdict !== 'mixed') return
    if (hasIndustrialGate && chk.room.use === 'entrance') return

    const zr: ZoneRemedy | undefined = zoneRemedies[r.zone.code]
    const roomName = chk.room.name.trim() || pairText(activities[chk.room.use], lang)
    const roomElem = ACTIVITY_ELEMENT[chk.room.use] ?? 'earth'
    const bridge = zr ? elementBridge(roomElem, zr.element, lang) : undefined
    const oils: string[] = []

    if (chk.room.use === 'toilet') {
      oils.push(
        `${oilName('toilet', lang)} (${t('beside seat', 'सीट के पास')})`,
        `${oilName('universal', lang)} (${t('outside door threshold', 'द्वार के बाहर')})`,
      )
    } else if (chk.room.use === 'kitchen') {
      const isNE = r.zone.code === 'NE'
      oils.push(
        isNE
          ? `${oilName('universal', lang)} (${t('floor near stove', 'चूल्हे के पास फर्श पर')})`
          : `${oilName('stopper', lang)} (${t('floor near burner stance', 'चूल्हे के सामने फर्श पर')})`,
        `${oilName('toilet', lang)} (${t('under kitchen sink', 'सिंक के नीचे')})`,
      )
    } else if (
      chk.room.use === 'entrance' ||
      chk.room.use === 'inward' ||
      chk.room.use === 'dispatch' ||
      chk.room.use === 'rawDoor'
    ) {
      if (verdict === 'review') {
        oils.push(
          `${oilName('stopper', lang)} (${t('threshold buffer', 'द्वार दोष शांति')})`,
          `${oilName('opener', lang)} + ${oilName('booster', lang)} (${t('virtual entry in positive zone', 'शुभ ज़ोन में आभासी द्वार')})`,
        )
      } else {
        oils.push(`${oilName('dir_ne_water_air', lang)}`)
      }
    } else {
      oils.push(
        `${oilName(zr?.element === 'water' || zr?.element === 'air' ? 'dir_ne_water_air' : 'dir_se_sw_w_nw', lang)}`,
      )
    }

    const metalText =
      chk.room.use === 'toilet'
        ? zr
          ? pairText(zr.metal, lang)
          : undefined
        : zr
          ? `${pairText(zr.metal, lang)} (${bridge?.bridgeMetal ?? pairText(zr.metal, lang)})`
          : bridge?.bridgeMetal
    const colorText = zr
      ? `${t('Zone:', 'ज़ोन:')} ${pairText(zr.color, lang)} · ${t('Bridge:', 'सेतु:')} ${bridge?.bridgeColor ?? ''}`
      : bridge?.bridgeColor
    const isGate =
      chk.room.use === 'entrance' ||
      chk.room.use === 'inward' ||
      chk.room.use === 'dispatch' ||
      chk.room.use === 'rawDoor'
    const isFactoryTemple = industrial && (chk.room.use === 'temple' || chk.room.use === 'puja')

    cards.push({
      key: `remedy-room-${index}-${chk.room.use}-${r.zone.code}`,
      category: isGate ? 'entrance' : 'room',
      severity: verdict,
      zoneCode: r.zone.code,
      title: `${roomName} · ${r.zone.code} (${pairText(r.zone.name, lang)})`,
      metalStrip: isGate || chk.room.use === 'toilet' ? `${t('Threshold strip:', 'दहलीज पट्टी:')} ${metalText ?? ''}` : metalText,
      colorStrip: colorText,
      elementFix: bridge?.summary,
      objects: zr ? pairText(zr.objects, lang) : undefined,
      oils,
      summary: isFactoryTemple
        ? t(
            'Place the factory temple primarily in West (preferred) or NE as an alternative per industrial guidelines, separated from raw storage and toilets with open left-right shoulder clearance.',
            'औद्योगिक नियमों के अनुसार कारखाने का मंदिर मुख्यतः पश्चिम या विकल्प रूप में ईशान (NE) में शौचालय व कच्चे माल से अलग रखें और दोनों ओर खुली जगह छोड़ें।',
          )
        : (zr ? pairText(zr.action, lang) : '') +
          (bridge ? ` ${bridge.summary}` : ''),
    })
  })

  // 2. Industrial Gate Check
  if (industrial && property.site?.gate?.length) {
    const gc = gateCheck(property.site)
    if (gc.status === 'review') {
      const span = property.site.gate.join('–')
      cards.push({
        key: `remedy-gate-${span}`,
        category: 'entrance',
        severity: gc.status,
        title: `${t('Industrial Gate Span', 'औद्योगिक मुख्य द्वार')} · ${span}`,
        metalStrip: t('Copper or Brass concealed threshold strip + 0° Shree/Vastu Yantra', 'ताँबे या पीतल की पट्टी + 0° वास्तु यंत्र'),
        colorStrip: t('Keep approach clean; avoid cracked grey/black patches on NE/SE gate aprons', 'द्वार मार्ग स्वच्छ रखें; असमान गहरा रंग टालें'),
        oils: [oilName('stopper', lang), oilName('opener', lang), oilName('booster', lang)],
        summary: t(
          'Rebalance non-optimal multi-pada factory gates using threshold metal strips (per directional zone), Stopper Oil across the defective span, and an Opener + Booster virtual triangle on a favourable wall without blocking dispatch logistics.',
          'असंतुलित औद्योगिक द्वार पर संबंधित दिशा धातु पट्टी, दोषपूर्ण भाग पर स्टॉपर ऑयल तथा अनुकूल दीवार पर ओपनर+बूस्टर त्रिकोण से बिना संचालन रोके सुधार करें।',
        ),
      })
    }
  }

  // 3. Plot Corners & West Cut
  const cornersMap = property.site?.corners ?? {}
  for (const [corner, val] of Object.entries(cornersMap)) {
    if (!val || val === 'intact') continue
    if (corner === 'NE' && val === 'extension' && !industrial) continue
    const zr = zoneRemedies[corner]
    cards.push({
      key: `remedy-corner-${corner}-${val}`,
      category: 'corner',
      severity: 'review',
      zoneCode: corner,
      title: `${corner} · ${val === 'cut' ? t('Corner Cut', 'कोण कटाव') : t('Corner Extension', 'कोण विस्तार')}`,
      metalStrip: zr ? pairText(zr.metal, lang) : undefined,
      colorStrip: zr ? pairText(zr.color, lang) : undefined,
      elementFix:
        val === 'cut'
          ? t(
              'Virtually extend missing geometry with clean mirror/color/metal strip along inner wall and directional pyramids.',
              'कटे कोने के वर्चुअल विस्तार हेतु आंतरिक दीवार पर उपयुक्त धातु पट्टी, रंग संतुलन व दिशा पिरामिड उपयोग करें।',
            )
          : t(
              'Isolate excessive extension mentally/visually using boundary tape/metal strip along the true rectangle line.',
              'अतिरिक्त विस्तार को मूल आयत रेखा पर धातु पट्टी या रंग विभाजन से संतुलित करें।',
            ),
      oils: val === 'cut' ? [oilName('booster', lang)] : [oilName('stopper', lang)],
      summary: `${corner}: ${zr ? pairText(zr.action, lang) : ''} ${val === 'cut' && corner === 'SW' ? t('Golden Yellow SW flag on roof & solid Chabutra help restore missing Earth anchor.', 'SW छत पर सुनहरा पीला ध्वज व ठोस चबूतरा पृथ्वी स्थिरता लौटाने में सहायक हैं।') : ''}`.trim(),
    })
  }

  if (industrial && property.site?.westCut) {
    cards.push({
      key: 'remedy-west-cut',
      category: 'corner',
      severity: 'review',
      zoneCode: 'W',
      title: t('West Side Boundary Cut', 'पश्चिम सीमा कटाव'),
      metalStrip: pairText(zoneRemedies.W.metal, lang),
      colorStrip: pairText(zoneRemedies.W.color, lang),
      oils: [oilName('booster', lang)],
      summary: t(
        'Restore West Gains sector virtually using an internal Iron/White-metal line, Ashoka Pillar / round metallic decor, and clean white storage alignment.',
        'पश्चिम लाभ क्षेत्र को लोहे/श्वेत धातु की सीमा रेखा, अशोक स्तंभ व व्यवस्थित श्वेत सज्जा से संतुलित करें।',
      ),
    })
  }

  // 4. 45 Devta Defects (matched against each Devta's avoids + universal structural/water defects)
  const fields = property.site?.fields ?? {}
  for (const [id, rawObs] of Object.entries(fields)) {
    const obsList = Array.isArray(rawObs) ? rawObs : rawObs ? [rawObs] : []
    const meta = devtas.find((d) => d.id === id)
    const avoids = new Set<string>(meta?.avoids ?? [])
    const bad = obsList.filter(
      (o) =>
        o !== 'open' &&
        (avoids.has(o) ||
          o === 'toilet' ||
          o === 'pillar' ||
          o === 'pit' ||
          o === 'sewer' ||
          o === 'tank' ||
          o === 'wall' ||
          (id === 'BR' && o === 'kitchen')),
    )
    if (bad.length === 0) continue
    const dr = devtaRemedies[id]
    if (!dr) continue
    cards.push(buildDevtaRemedyCard(id, dr, bad, lang))
  }

  // 5. Site Tests Non-Structural Remedies (physical/energetic defects only; exclude readiness checklist & neutral mixed ratings)
  const NEUTRAL_EXCLUDED = new Set(['test-soil-fill', 'test-water-ret', 'test-water-spin', 'test-smell', 'test-soil-class', 'test-excavation'])
  const testFindings = evaluateSiteTests(property.site?.tests, lang).filter((a) => {
    if (a.key === 'test-readiness' || a.status === 'match') return false
    if (a.status === 'mixed' && NEUTRAL_EXCLUDED.has(a.key)) return false
    return true
  })
  for (const tf of testFindings) {
    const oils: string[] = [oilName('bhumi_water', lang)]
    let extra = ''
    if (tf.key === 'test-vithi') {
      oils.splice(0, 1, oilName('stopper', lang), oilName('emf', lang))
      extra = t(
        ' Install protective brass/copper gate shield, sacred Swastik/Om above door, or convex mirror/foliage barrier outside rather than shifting structural walls.',
        ' दीवार तोड़े बिना प्रवेश रेखा पर पीतल/ताँबे का अवरोध, द्वार पर स्वास्तिक/ॐ व बाहर हरित पौधों का आवरण लगाएँ।',
      )
    } else if (tf.key === 'test-basement') {
      oils.splice(0, 1, oilName('booster', lang), oilName('center', lang))
      extra = t(
        ' Brighten sunken SW/West sub-grade thoroughly, add solid golden-yellow stone weight / Chabutra fill in SW corner, and keep Brahmasthan light.',
        ' नीचे बसे SW/पश्चिम तल में उज्ज्वल प्रकाश रखें, नैऋत्य में ठोस पीला भार/चबूतरा बनाएँ व ब्रह्मस्थान हल्का रखें।',
      )
    } else if (tf.key === 'test-dowsing' || tf.key === 'test-stress-signs') {
      oils.splice(0, 1, oilName('emf', lang), oilName('bhumi_water', lang))
      extra = t(
        ' Shift beds and study chairs 2–3 ft off detected crossing lines and place copper/brass neutralizing rods with rock-salt cleansing.',
        ' डाउजिंग तनाव बिंदु से पलंग व मेज़ हटाएँ और तांबे/पीतल की छड़ व सेंधा नमक शुद्धिकरण अपनाएँ।',
      )
    }
    cards.push({
      key: `remedy-${tf.key}`,
      category: 'site',
      severity: tf.status === 'review' ? 'review' : 'mixed',
      title: tf.title,
      oils,
      summary: tf.detail + extra,
    })
  }

  return { cards }
}

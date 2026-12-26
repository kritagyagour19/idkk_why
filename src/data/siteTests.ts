import type { SurroundingFlag } from '../core/site'
import type { Verdict } from '../core/vastu'

export type Bi = readonly [string, string]

export type OptionRule<T extends string> = {
  id: T
  label: Bi
  status: Verdict
  detail: Bi
}

export type RingInfo = {
  id: 'brahmasthan' | 'daivik' | 'manushya' | 'paisach'
  name: Bi
  padas: number
  role: Bi
  guidance: Bi
}

export const bhoomiVibhajanRings: RingInfo[] = [
  {
    id: 'brahmasthan',
    name: ['Brahmasthan (Center)', 'ब्रह्मस्थान (केंद्र)'],
    padas: 9,
    role: ['Supreme openness & prana', 'सर्वोच्च खुलापन और प्राण-प्रवाह'],
    guidance: [
      'Keep open, light, and free of heavy columns, stairs, septic tanks, or dark storage.',
      'केंद्र को खुला और हल्का रखें; भारी स्तंभ, सीढ़ी, सेप्टिक टैंक या बंद भंडार से बचें।',
    ],
  },
  {
    id: 'daivik',
    name: ['Daivik Ring', 'दैविक वलय'],
    padas: 8,
    role: ['Sacred & restorative core', 'आध्यात्मिक व शांत क्षेत्र'],
    guidance: [
      'Suited for mandir prayer spaces, quiet healing rest, and inner circulation.',
      'पूजा, विश्राम और शांत आंतरिक आवागमन के लिए उपयुक्त वलय।',
    ],
  },
  {
    id: 'manushya',
    name: ['Manushya Ring', 'मानुष्य वलय'],
    padas: 16,
    role: ['Daily family & work life', 'दैनिक जीवन व कार्य क्षेत्र'],
    guidance: [
      'Main habitable band for living rooms, kitchens, study, dining, and workstations.',
      'बैठक, रसोई, अध्ययन, भोजन और मुख्य कार्य क्षेत्रों का प्रमुख उपयोग-वलय।',
    ],
  },
  {
    id: 'paisach',
    name: ['Paisach / Outer Ring', 'पैशाच / बाह्य वलय'],
    padas: 32,
    role: ['Perimeter & threshold buffer', 'सीमा व प्रवेश सुरक्षा वलय'],
    guidance: [
      'Best used for perimeter walkways, verandahs, storage, and mapped gates; avoid placing beds tight against harsh outer junctions.',
      'बरामदा, मार्ग, भंडार व निर्धारित मुख्य द्वार हेतु उपयुक्त; बाहरी तीव्र जोड़ों से सटाकर शयन न रखें।',
    ],
  },
]

export const soilFillOptions: OptionRule<'overflow' | 'equal' | 'less'>[] = [
  {
    id: 'overflow',
    label: ['Earth overflows pit (Uttam)', 'खुदी मिट्टी गड्ढे से अधिक (उत्तम)'],
    status: 'match',
    detail: [
      'Dense, well-compacted subsoil yields excess volume when returned—favorable for stability and prosperity.',
      'वापस भरने पर मिट्टी बचना सघन, समृद्ध और स्थिर भूमि का शुभ संकेत है।',
    ],
  },
  {
    id: 'equal',
    label: ['Exact level fill (Madhyam)', 'मिट्टी बराबर भरती है (मध्यम)'],
    status: 'mixed',
    detail: [
      'Neutral earth density; proceed with standard soil compaction and periodic foundation checks.',
      'भूमि का घनत्व मध्यम है; सामान्य ठुकाई और नींव परीक्षण के साथ निर्माण करें।',
    ],
  },
  {
    id: 'less',
    label: ['Pit stays short / sunken (Adham)', 'मिट्टी कम पड़ती है (अधम)'],
    status: 'review',
    detail: [
      'Loose or porous stratum settles below grade; compact deeply, replenish sweet earth, and reinforce South-West footing.',
      'मिट्टी धँसने वाली या भुरभुरी है; गहरी कुटाई करें, स्वच्छ मिट्टी भरें और नैऋत्य नींव सुदृढ़ करें।',
    ],
  },
]

export const waterRetentionOptions: OptionRule<'full' | 'partial' | 'empty'>[] = [
  {
    id: 'full',
    label: ['Holds water well overnight', 'रात भर गड्ढे में पानी टिकता है'],
    status: 'match',
    detail: [
      'Good moisture cohesion and calm subsoil bearing capacity.',
      'भूमि की नमी धारण क्षमता उत्तम है और आधार स्थिर है।',
    ],
  },
  {
    id: 'partial',
    label: ['Partially retained / damp pit', 'आंशिक जल शेष / नमी बनी रही'],
    status: 'mixed',
    detail: [
      'Moderate percolation; verify rainwater slope toward North-East and avoid basement dampening.',
      'मध्यम रिसाव है; उत्तर-पूर्व ढलान और सीलन-रोधी उपाय सुनिश्चित करें।',
    ],
  },
  {
    id: 'empty',
    label: ['Drains dry rapidly / cracks', 'पानी शीघ्र सूख जाता है / दरारें'],
    status: 'review',
    detail: [
      'Dry or fractured subsoil drains vitality; consolidate foundation strata and balance South-West Earth element.',
      'भूमि अति-शुष्क या दरारयुक्त है; नींव स्थिर करें और नैऋत्य में पृथ्वी तत्व संतुलित करें।',
    ],
  },
]

export const waterSpinOptions: OptionRule<'cw' | 'ccw' | 'still'>[] = [
  {
    id: 'cw',
    label: ['Clockwise rotation', 'दक्षिणावर्त घुमाव'],
    status: 'match',
    detail: [
      'Plotted clockwise motion mirrors positive Vastu Purusha circulation.',
      'जल व पुष्प का दक्षिणावर्त घुमाव सकारात्मक ऊर्जा प्रवाह का संकेत है।',
    ],
  },
  {
    id: 'still',
    label: ['Still / centered float', 'स्थिर / मध्य में'],
    status: 'mixed',
    detail: [
      'Calm static water without strong vortex; check site air movement and drainage gradient.',
      'जल शांत व स्थिर है; वायु प्रवाह और ढलान का सामान्य संतुलन जांचें।',
    ],
  },
  {
    id: 'ccw',
    label: ['Counter-clockwise rotation', 'वामावर्त घुमाव'],
    status: 'review',
    detail: [
      'Anti-clockwise swirl signals conflicting subsoil flow; pair with dowsing check before placing bedrooms.',
      'वामावर्त घुमाव असंतुलित प्रवाह दर्शाता है; शयनकक्ष तय करने से पहले डाउजिंग जांच कराएँ।',
    ],
  },
]

export const smellOptions: OptionRule<'pleasant' | 'neutral' | 'foul'>[] = [
  {
    id: 'pleasant',
    label: ['Fresh / earthy sweet aroma', 'सुगंधित / स्वच्छ मिट्टी की गंध'],
    status: 'match',
    detail: [
      'Sweet earthen fragrance confirms healthy aerobic soil without stagnation.',
      'मीठी सौंधी गंध शुद्ध व जीवंत मिट्टी का श्रेष्ठ लक्षण है।',
    ],
  },
  {
    id: 'neutral',
    label: ['Clean odorless soil', 'गंधहीन सामान्य मिट्टी'],
    status: 'mixed',
    detail: [
      'Neutral inorganic earth; perform standard Bhumi Pujan before excavation.',
      'गंधहीन सामान्य भूमि है; निर्माण से पूर्व विधिपूर्वक भूमि पूजन करें।',
    ],
  },
  {
    id: 'foul',
    label: ['Foul / rotting / pungent odor', 'दुर्गंध / सड़न या तीखी गंध'],
    status: 'review',
    detail: [
      'Trapped organic decay or marsh gas; excavate contaminated layer, sun-dry pit, and purify with Panch-Gavya & lime.',
      'सड़न या दूषित परत का संकेत है; अशुद्ध मिट्टी हटाएँ, धूप दिखाएँ और पंचगव्य से शुद्धिकरण करें।',
    ],
  },
]

export const excavationFindOptions: { id: 'clear' | 'bricks' | 'charcoal' | 'bones' | 'anthill'; label: Bi; verdict: Verdict }[] = [
  { id: 'clear', label: ['Clean natural earth / sand', 'स्वच्छ मिट्टी / बालू (कोई दोष नहीं)'], verdict: 'match' },
  { id: 'bricks', label: ['Old bricks / stone debris', 'पुरानी ईंटें / पत्थर के अवशेष'], verdict: 'mixed' },
  { id: 'charcoal', label: ['Ash or burnt charcoal layer', 'राख या जला हुआ कोयला'], verdict: 'review' },
  { id: 'bones', label: ['Bones / skull / waste layer', 'हड्डियाँ या अपशिष्ट अंश'], verdict: 'review' },
  { id: 'anthill', label: ['Termite mound / ant burrows', 'दीमक की बांबी / बिल'], verdict: 'review' },
]

export const lampTestOptions: OptionRule<'steady_ne' | 'burns_well' | 'extinguishes'>[] = [
  {
    id: 'steady_ne',
    label: ['Flame steady / leans North-East', 'लौ स्थिर / ईशान (NE) की ओर झुकी'],
    status: 'match',
    detail: [
      'Four-wick lamp burns briskly with North-East affinity—sign of balanced sub-grade air and vitality.',
      'दीपक की लौ स्थिर व ईशानमुखी रहना शुद्ध प्राणवायु और शुभ भूमि का प्रमाण है।',
    ],
  },
  {
    id: 'burns_well',
    label: ['Burns steadily until oil finishes', 'तेल समाप्ति तक स्थिर जलता रहा'],
    status: 'match',
    detail: [
      'No suffocating ground gases detected inside the test pit.',
      'परीक्षण गड्ढे में किसी विषैली या बाधक गैस का अभाव है।',
    ],
  },
  {
    id: 'extinguishes',
    label: ['Flickers or goes out prematurely', 'लौ बार-बार बुझ जाती है'],
    status: 'review',
    detail: [
      'Low air oxygen, high seepage, or sub-grade dampness; ventilate trenches, check drainage, and re-test.',
      'गड्ढे में नमी या भारी गैस का संकेत है; वायु-निकास और जल निकासी सुधार कर पुनः परीक्षण करें।',
    ],
  },
]

export const prishthaBhumiOptions: OptionRule<'kurma' | 'gaja' | 'daitya' | 'naga'>[] = [
  {
    id: 'kurma',
    label: ['Kurma Prishtha (Center raised, slopes out)', 'कूर्म पृष्ठ (मध्य ऊँचा, चारों ओर ढलान)'],
    status: 'match',
    detail: [
      'Tortoise-back terrain nourishes harmony, steady leadership, and balanced drainage.',
      'कूर्म पृष्ठ भूमि समृद्धि, उत्तम स्वास्थ्य और शांत स्थिरता प्रदान करती है।',
    ],
  },
  {
    id: 'gaja',
    label: ['Gaja Prishtha (SW / S / W elevated)', 'गज पृष्ठ (नैऋत्य / दक्षिण / पश्चिम ऊँचा)'],
    status: 'match',
    detail: [
      'Elephant-back rise in South-West, South, and West supports authority, strength, and retention.',
      'गज पृष्ठ (दक्षिण-पश्चिम ऊँचा) धन संचय, स्थायित्व और नेतृत्व हेतु अत्यंत शुभ है।',
    ],
  },
  {
    id: 'daitya',
    label: ['Daitya Prishtha (NE / E raised, SW low)', 'दैत्य पृष्ठ (ईशान/पूर्व ऊँचा, नैऋत्य नीचा)'],
    status: 'review',
    detail: [
      'Reverse slope drains positive inflow and burdens North-East; level plot toward SW high / NE low and strengthen SW platform.',
      'उल्टा ढलान ऊर्जा व धन को रोकता है; नैऋत्य को ऊँचा व ईशान को नीचा समतल करें तथा SW चबूतरा बनाएँ।',
    ],
  },
  {
    id: 'naga',
    label: ['Naga Prishtha (Elongated, depressed middle)', 'नाग पृष्ठ (लंबा व मध्य से धँसा)'],
    status: 'review',
    detail: [
      'Serpentine pinch squeezes Brahmasthan flow; re-grade center level and split long footprint proportionally.',
      'नाग पृष्ठ में ब्रह्मस्थान संकुचित रहता है; मध्य भाग समतल कर ज़ोन अनुपात संतुलित करें।',
    ],
  },
]

export const soilClassOptions: OptionRule<
  'brahmin_white' | 'kshatriya_red' | 'vaishya_yellow' | 'shudra_black' | 'marshy_saline' | 'rocky_uneven'
>[] = [
  {
    id: 'brahmin_white',
    label: ['White, cooling sandy-loam (Peace / study)', 'श्वेत, शीतल दोमट मिट्टी (शांति / ज्ञान)'],
    status: 'match',
    detail: [
      'Pure, calm soil prized for homes, education, healing clinics, and meditative focus.',
      'श्वेत सुगंधित मिट्टी आवास, शिक्षा, पूजा और शांति के लिए सर्वोत्तम मानी जाती है।',
    ],
  },
  {
    id: 'kshatriya_red',
    label: ['Red firm earth (Initiative / governance)', 'लाल सघन मिट्टी (नेतृत्व / पराक्रम)'],
    status: 'match',
    detail: [
      'Iron-rich cohesive red earth brings decisive enterprise, discipline, and protection.',
      'लाल मिट्टी प्रशासन, उद्योग और साहसपूर्ण कार्यों के लिए अनुकूल है।',
    ],
  },
  {
    id: 'vaishya_yellow',
    label: ['Golden yellow earth (Trade / finance)', 'पीली मिट्टी (व्यापार / समृद्धि)'],
    status: 'match',
    detail: [
      'Golden soil favors steady commerce, retail trade, and family wealth accumulation.',
      'पीली मिट्टी व्यापार, वाणिज्य और आर्थिक वृद्धि के लिए अत्यंत शुभ है।',
    ],
  },
  {
    id: 'shudra_black',
    label: ['Heavy black expansive clay (Regur)', 'काली भारी चिकनी मिट्टी'],
    status: 'mixed',
    detail: [
      'Expansive moisture-holding clay demands deep engineered sand cushion and sub-grade waterproofing.',
      'काली मिट्टी फूलती-सिकुड़ती है; नींव के नीचे रेत कुशन और जल-रोधी उपाय अनिवार्य हैं।',
    ],
  },
  {
    id: 'marshy_saline',
    label: ['Marshy / saline / waterlogged', 'दलदली / क्षारीय / जलभराव वाली'],
    status: 'review',
    detail: [
      'Weak bearing and salt dampness erode foundations; raise plinth, drain subsoil, and treat earth before building.',
      'कमज़ोर व लवणीय भूमि निर्माण हेतु अनुपयुक्त है; जल-निकासी, ऊँचा प्लिंथ व भूमि शोधन करें।',
    ],
  },
  {
    id: 'rocky_uneven',
    label: ['Jagged rock / thorny scrub / uneven hollows', 'पथरीली / कँटीली / ऊबड़-खाबड़'],
    status: 'review',
    detail: [
      'Boulders, crevices, and sharp slope breaks disturb grid stability; level rock beds and purify surface layer.',
      'असमान चट्टान व गड्ढे ऊर्जा खंडित करते हैं; समतलीकरण और पत्थर-निवारण के बाद निर्माण करें।',
    ],
  },
]

export const dowsingStatusOptions: OptionRule<'clear' | 'mild' | 'strong'>[] = [
  {
    id: 'clear',
    label: ['Clear — L-rods / pendulum neutral', 'सामान्य — कोई जियोपैथिक तनाव नहीं'],
    status: 'match',
    detail: [
      'Field scan shows clean subtle resonance without disturbing grid crossings.',
      'डाउजिंग परीक्षण में कोई तीव्र भूमिगत जलधारा या तनाव रेखा नहीं मिली।',
    ],
  },
  {
    id: 'mild',
    label: ['Mild localized grid pull', 'हल्का स्थानीय तनाव / खिंचाव'],
    status: 'mixed',
    detail: [
      'Mark active grid lines away from bed heads and work chairs; neutralize with copper rods and rock-salt clearing.',
      'चिन्हित रेखा पर बिस्तर या कुर्सी न रखें; तांबे की छड़ व समुद्री नमक से संतुलन करें।',
    ],
  },
  {
    id: 'strong',
    label: ['Strong stress line / water vein crossing', 'तीव्र जियोपैथिक तनाव / जल-शिरा क्रॉसिंग'],
    status: 'review',
    detail: [
      'Avoid continuous sleep or desk seating directly over crossing; place copper helix/rods along entry vector and re-verify.',
      'तीव्र तनाव बिंदु पर शयन/कार्य टालें; तांबे की रॉड, क्रिस्टल व दिशावार उपचार कर पुनः डाउजिंग जाँचें।',
    ],
  },
]

export const stressSignOptions: {
  id: 'cracks' | 'damp' | 'bent_trees' | 'pests' | 'emf_nearby' | 'pet_avoidance'
  label: Bi
}[] = [
  { id: 'cracks', label: ['Recurring wall/floor cracks', 'दीवारों या फर्श में बार-बार दरारें'] },
  { id: 'damp', label: ['Chronic seepage or rising damp', 'लगातार सीलन या नमी'] },
  { id: 'bent_trees', label: ['Twisted / stunted site trees', 'मुड़े हुए या सूखते पेड़-पौधे'] },
  { id: 'pests', label: ['Termite, ant or beehive clusters', 'दीमक, चींटी या छत्तों का जमाव'] },
  { id: 'emf_nearby', label: ['Substation / transformer / high-tension nearby', 'पास में ट्रांसफार्मर / हाई-टेंशन लाइन'] },
  { id: 'pet_avoidance', label: ['Animals avoid specific room spots', 'पशु विशेष स्थान पर न बैठें / बेचैनी'] },
]

export const vithiShoolaOptions: OptionRule<
  'none' | 'N_NE' | 'E_NE' | 'S_SE' | 'W_NW' | 'N_NW' | 'E_SE' | 'S_SW' | 'W_SW'
>[] = [
  {
    id: 'none',
    label: ['No road T-junction hit', 'कोई वीथी शूल (टी-जंक्शन) नहीं'],
    status: 'match',
    detail: ['Clean frontage with no direct oncoming road spear.', 'मुख्य भूखंड पर किसी सीधी सड़क का आघात नहीं है।'],
  },
  {
    id: 'N_NE',
    label: ['North road into North-East (N–NE) · Shubh', 'उत्तर से ईशान (N–NE) वीथी शूल · शुभ'],
    status: 'match',
    detail: ['Draws clarity, wealth inflow, and spiritual/educational growth.', 'धन, ज्ञान और शांति का शुभ प्रवाह प्रदान करता है।'],
  },
  {
    id: 'E_NE',
    label: ['East road into North-East (E–NE) · Shubh', 'पूर्व से ईशान (E–NE) वीथी शूल · शुभ'],
    status: 'match',
    detail: ['Brings recognition, social goodwill, and vital morning prana.', 'सफलता, सम्मान और उत्तम स्वास्थ्य में सहायक।'],
  },
  {
    id: 'S_SE',
    label: ['South road into South-East (S–SE) · Shubh', 'दक्षिण से आग्नेय (S–SE) वीथी शूल · शुभ'],
    status: 'match',
    detail: ['Supports brisk business velocity and financial liquidity.', 'व्यापार गति, नकदी और सक्रियता बढ़ाता है।'],
  },
  {
    id: 'W_NW',
    label: ['West road into North-West (W–NW) · Shubh', 'पश्चिम से वायव्य (W–NW) वीथी शूल · शुभ'],
    status: 'match',
    detail: ['Helps public reach, transport, and supportive alliances.', 'जनसंपर्क, गतिशीलता व सहयोग बढ़ाने में अनुकूल।'],
  },
  {
    id: 'N_NW',
    label: ['North road into North-West (N–NW) · Ashubh', 'उत्तर से वायव्य (N–NW) वीथी शूल · दोष'],
    status: 'review',
    detail: ['Restless mind, fluctuating cash, and stress on female elders; shield gate line with brass/mirror remedy.', 'अस्थिरता, खर्च और तनाव बढ़ सकता है; पीतल/दर्पण व द्वार सुरक्षा उपाय अपनाएँ।'],
  },
  {
    id: 'E_SE',
    label: ['East road into South-East (E–SE) · Ashubh', 'पूर्व से आग्नेय (E–SE) वीथी शूल · दोष'],
    status: 'review',
    detail: ['Triggers Fire agitation, disputes, or cash delays; calm Agni edge with copper buffer and green planters.', 'कलह, अग्नि असंतुलन व अनावश्यक व्यय का संकेत; तांबे व हरित अवरोध से शांत करें।'],
  },
  {
    id: 'S_SW',
    label: ['South road into South-West (S–SW) · Ashubh', 'दक्षिण से नैऋत्य (S–SW) वीथी शूल · दोष'],
    status: 'review',
    detail: ['Heavy destabilizing strike on ancestral stability; place thick solid compound wall & SW earth buffer.', 'स्थायित्व व स्वास्थ्य पर भारी आघात; ठोस दीवार, ऊँचा चबूतरा और पृथ्वी उपचार करें।'],
  },
  {
    id: 'W_SW',
    label: ['West road into South-West (W–SW) · Ashubh', 'पश्चिम से नैऋत्य (W–SW) वीथी शूल · दोष'],
    status: 'review',
    detail: ['Slows skill output and career footing; reinforce SW boundary mass and keep road line closed to entry.', 'करियर व प्रतिष्ठा में बाधा दे सकता है; नैऋत्य सीमा ठोस रखें व सीधा प्रवेश टालें।'],
  },
]

export const basementOptions: OptionRule<'none' | 'whole' | 'N_E_NE' | 'S_W_SW' | 'partial_other'>[] = [
  {
    id: 'none',
    label: ['No basement', 'बेसमेंट नहीं है'],
    status: 'match',
    detail: ['Uniform slab-on-grade preserves natural earth support everywhere.', 'संपूर्ण भूखंड पर प्राकृतिक आधार समान रूप से स्थिर है।'],
  },
  {
    id: 'whole',
    label: ['Full basement under entire footprint', 'पूरे भवन के नीचे एकसमान बेसमेंट'],
    status: 'match',
    detail: ['Symmetrical excavation avoids lop-sided sub-grade depression; prioritize bright ventilation.', 'समान गहराई से दिशा-संतुलन बना रहता है; पर्याप्त प्रकाश और वायु निकास रखें।'],
  },
  {
    id: 'N_E_NE',
    label: ['Partial in North / East / NE', 'आंशिक बेसमेंट उत्तर / पूर्व / ईशान में'],
    status: 'match',
    detail: ['Depressing the Water & Air sectors aligns with classical NE lightness—ideal slope orientation.', 'ईशान/उत्तर/पूर्व का हल्का और नीचा होना वास्तु अनुरूप शुभ स्थिति है।'],
  },
  {
    id: 'S_W_SW',
    label: ['Partial in South / West / SW', 'आंशिक बेसमेंट दक्षिण / पश्चिम / नैऋत्य में'],
    status: 'review',
    detail: ['Hollowing South-West weakens stability and Earth anchorage; keep bright lighting, heavy yellow earth fill/ballast, or confine heavy storage to SW.', 'नैऋत्य या दक्षिण-पश्चिम में गड्ढा/खालीपन अस्थिरता देता है; भारी भंडार या पीले तत्व से भार संतुलित करें।'],
  },
  {
    id: 'partial_other',
    label: ['Asymmetric partial (SE / NW / center)', 'असमान आंशिक (आग्नेय / वायव्य / मध्य)'],
    status: 'mixed',
    detail: ['Keep Brahmasthan unexcavated if possible and avoid dark stagnant dampness in SE fire sector.', 'संभव हो तो ब्रह्मस्थान खुला/ठोस रखें और आग्नेय में नमी या सीलन न रहने दें।'],
  },
]

export const surroundingOptions: { id: SurroundingFlag; label: Bi; guidance: Bi }[] = [
  {
    id: 'tall_N_E',
    label: ['Tall shadow structures blocking North / East', 'उत्तर या पूर्व में बहुत ऊँचे अवरोध / छाया'],
    guidance: [
      'Morning light and prana inflow are obstructed; intensify bright interior daylighting & keep NE glass clean and uncluttered.',
      'प्रातःकालीन सूर्य व प्राण-प्रवाह बाधित है; ईशान में उज्ज्वल प्रकाश, स्वच्छ दर्पण/काँच व हल्कापन बनाएँ।',
    ],
  },
  {
    id: 'temple_shadow',
    label: ['Temple / sacred spire shadow falls on home', 'मंदिर या धार्मिक शिखर की छाया घर पर पड़ना'],
    guidance: [
      'Maintain respectful courtyard setback from temple wall/flag shadow and keep daily entrance clean with auspicious symbols.',
      'मंदिर की छाया से उचित खुली दूरी रखें और प्रवेश द्वार पर शुभ चिन्ह व स्वच्छता बनाए रखें।',
    ],
  },
  {
    id: 'above_bank',
    label: ['Plot sits sharply below adjacent road / embankment', 'सड़क या बाँध से काफ़ी नीचे दबा हुआ प्लॉट'],
    guidance: [
      'Elevate main plinth above high-water road level so storm runoff and heavy traffic energy do not pour inward.',
      'भवन की कुर्सी (प्लिंथ) सड़क से ऊँची रखें ताकि वर्षा जल व नकारात्मक दबाव भीतर न आए।',
    ],
  },
  {
    id: 'dead_end',
    label: ['Cul-de-sac / stalled dead-end lane', 'बंद गली के अंतिम छोर पर प्लॉट'],
    guidance: [
      'Stagnant lane circulation requires active doorway lighting, clear wind chime / air flow, and vigorous NE openness.',
      'बंद गली में ऊर्जा जड़ हो सकती है; द्वार पर प्रकाश, स्वच्छ वायु-संचार और ईशान को सक्रिय रखें।',
    ],
  },
  {
    id: 'power_pylon',
    label: ['Transformer / transmission tower adjacent', 'पास में ट्रांसफार्मर या हाई-टेंशन टावर'],
    guidance: [
      'Shield nearest wall beds/study desks away from EMF side and plant dense insulating foliage along that boundary.',
      'विद्युत चुंबकीय क्षेत्र की ओर शयन या अध्ययन न रखें और उस सीमा पर घने हरित पौधे लगाएँ।',
    ],
  },
  {
    id: 'thorny_trees',
    label: ['Thorny trees or dried stumps on boundary', 'सीमा पर कँटीले वृक्ष या सूखे ठूँठ'],
    guidance: [
      'Replace prickly or dead trunks inside/near entry with soft tulsi, ashoka, jasmine, or balanced broad-leaf greens.',
      'कँटीले व सूखे पेड़ों के स्थान पर तुलसी, अशोक, मोगरा या सौम्य हरे पौधे लगाएँ।',
    ],
  },
]

export const readinessItems: {
  id: 'shilanyasLeveled' | 'boundariesVerified' | 'titleDocsChecked' | 'approachUnblocked' | 'drainageSlopeVerified'
  label: Bi
}[] = [
  { id: 'shilanyasLeveled', label: ['Plot cleared, leveled & Shilanyas ritual planned', 'भूमि समतल, स्वच्छ व शिलान्यास पूजन निश्चित'] },
  { id: 'boundariesVerified', label: ['Survey dimensions & corner pillars verified', 'नक्शे के अनुसार नाप व सीमा स्तंभ प्रमाणित'] },
  { id: 'titleDocsChecked', label: ['Registry, zoning & clear title papers verified', 'रजिस्ट्री, लैंड-यूज़ व स्वामित्व दस्तावेज़ जाँचे गए'] },
  { id: 'approachUnblocked', label: ['Entry gate approach unobstructed (no pole/pit vedha)', 'प्रवेश मार्ग अवरोध (खंभा/गड्ढा वेध) से मुक्त'] },
  { id: 'drainageSlopeVerified', label: ['Stormwater & wastewater gradient verified NE-ward', 'वर्षा व जल निकासी ढलान ईशान की ओर जाँचा गया'] },
]

export const siteTestSections = {
  bhumiPariksha: ['Bhumi Pariksha · Soil & Pit Tests', 'भूमि परीक्षण · मिट्टी, जल व दीपक परीक्षा'] as Bi,
  bhumiTypes: ['7 Types of Bhumi · Prishtha & Soil Class', 'भूमि प्रकार · पृष्ठ व मिट्टी वर्ण'] as Bi,
  vibhajan: ['Bhoomi Vibhajan · 4 Concentric Rings', 'भूमि विभाजन · चार संकेंद्रित वलय'] as Bi,
  geopathic: ['Geopathic Stress & Dowsing', 'जियोपैथिक तनाव व डाउजिंग जांच'] as Bi,
  vithiAndBasement: ['Vithi Shoola (Road Hits) & Basement', 'वीथी शूल (सड़क आघात) व बेसमेंट'] as Bi,
  surroundings: ['Existing Surroundings & External Vedha', 'आसपास का वातावरण व बाह्य वेध'] as Bi,
  readiness: ['Sanskar, Registry & Site Readiness', 'संस्कार, रजिस्ट्री व निर्माण तैयारी जांच'] as Bi,
  notSet: ['Not recorded yet', 'अभी दर्ज नहीं'] as Bi,
}

import type { TextPair } from './readingText'

export type ElementKey = 'water' | 'air' | 'fire' | 'earth' | 'space'

export type ZoneRemedy = {
  code: string
  element: ElementKey
  metal: TextPair
  color: TextPair
  supportiveColor: TextPair
  antiColor: TextPair
  objects: TextPair
  action: TextPair
}

export type DevtaRemedy = {
  id: string
  treatment: TextPair
  dhatu: TextPair
  ratna: TextPair
  symbol: TextPair
  vanaspati: TextPair
  offering: TextPair
  color: TextPair
}

export type EssentialOilRule = {
  id: string
  name: TextPair
  where: TextPair
  placement: TextPair
  avoid: TextPair
}

export type RemedyGuide = {
  id: string
  title: TextPair
  summary: TextPair
  points: TextPair[]
}

export const zoneRemedies: Record<string, ZoneRemedy> = {
  N: {
    code: 'N',
    element: 'water',
    metal: ['Aluminium', 'एल्युमिनियम'],
    color: ['Blue', 'नीला'],
    supportiveColor: ['Green', 'हरा'],
    antiColor: ['Red / Yellow', 'लाल / पीला'],
    objects: ['Green Tree, Kuber Brass/White Idol, Flowing Water Photo, Blue Flower Vase', 'हरा पौधा, कुबेर प्रतिमा, बहते जल का चित्र, नीला फूलदान'],
    action: ['Keep airy, uncluttered, and add gentle water motion or Kuber image without red accents.', 'उत्तर को स्वच्छ व हल्का रखें; जल-प्रवाह या कुबेर चित्र लगाएँ और लाल-पीले रंग टालें।'],
  },
  NNE: {
    code: 'NNE',
    element: 'water',
    metal: ['Aluminium', 'एल्युमिनियम'],
    color: ['Blue', 'नीला'],
    supportiveColor: ['Green', 'हरा'],
    antiColor: ['Red / Yellow', 'लाल / पीला'],
    objects: ['Dhanwantari Image, Blue Vase with Fresh Blue Flowers, Green Tree, Buddha', 'धन्वंतरि चित्र, नीला कलश व नीले पुष्प, हरा पौधा, बुद्ध प्रतिमा'],
    action: ['Ideal healing sanctuary; keep medicine storage tidy and balance toilets with green plants & aluminium strips.', 'स्वास्थ्य व प्रतिरोधक क्षेत्र; दवाइयाँ व्यवस्थित रखें तथा शौचालय दोष पर हरा पौधा व एल्युमिनियम पट्टी लगाएँ।'],
  },
  NE: {
    code: 'NE',
    element: 'water',
    metal: ['Aluminium', 'एल्युमिनियम'],
    color: ['Light Blue / Cream', 'हल्का नीला / क्रीम'],
    supportiveColor: ['Green / White', 'हरा / सफ़ेद'],
    antiColor: ['Red / Dark Yellow', 'लाल / गहरा पीला'],
    objects: ['Pyramid, Hanging Aluminium Wind Chimes, Pure Water Vessel, Meditation Cushions', 'पिरामिड, एल्युमिनियम विंड चाइम, स्वच्छ जल पात्र, ध्यान आसन'],
    action: ['Highest sanctity for clarity & intuition; keep bright and light—treat wrong-zone heat with green marble/stone & Universal Oil.', 'सर्वोच्च पवित्र दिशा; प्रकाश व स्वच्छता रखें—अग्नि या भारीपन दोष पर हरा पत्थर व यूनिवर्सल ऑयल उपयोग करें।'],
  },
  ENE: {
    code: 'ENE',
    element: 'air',
    metal: ['Stainless Steel', 'स्टेनलेस स्टील'],
    color: ['Green', 'हरा'],
    supportiveColor: ['Blue', 'नीला'],
    antiColor: ['White / Silver', 'सफ़ेद / चाँदी जैसा'],
    objects: ['Radiant Rising Sun, Laughing Buddha, Happy Family Photo, Fresh Greens', 'उगते सूर्य का चित्र, लाफिंग बुद्धा, प्रसन्न परिवार चित्र, हरे पौधे'],
    action: ['Supports joy and recreation; add lively indoor greenery and open airflow.', 'आनंद व ताज़गी का क्षेत्र; हरे पौधे लगाएँ और स्वच्छ वायु आवागमन रखें।'],
  },
  E: {
    code: 'E',
    element: 'air',
    metal: ['Stainless Steel', 'स्टेनलेस स्टील'],
    color: ['Green', 'हरा'],
    supportiveColor: ['Red (balanced accents)', 'लाल (सीमित स्पर्श)'],
    antiColor: ['White / Dark Yellow', 'सफ़ेद / गहरा पीला'],
    objects: ['Brass Rising Sun, Seven Running White Horses, Indra Symbol, Green Scenery', 'पीतल का उगता सूर्य, दौड़ते सात श्वेत घोड़े, इंद्र प्रतीक, हरित दृश्य'],
    action: ['Governs social & government connect; mount brass Sun clean at eye level and encourage morning light.', 'सामाजिक व राजकीय संपर्क का क्षेत्र; पूर्व दीवार पर पीतल का सूर्य लगाएँ और प्रातःकालीन प्रकाश खुला रखें।'],
  },
  ESE: {
    code: 'ESE',
    element: 'air',
    metal: ['Stainless Steel', 'स्टेनलेस स्टील'],
    color: ['Green', 'हरा'],
    supportiveColor: ['Red', 'लाल'],
    antiColor: ['White / Dark Blue', 'सफ़ेद / गहरा नीला'],
    objects: ['Kamdhenu Cow, Pair of Rabbits, Samudra Manthan Art, Mixer/Grinder', 'कामधेनु गाय, खरगोश युगल, समुद्र मंथन चित्र, मिक्सर/चक्की उपकरण'],
    action: ['Channel overthinking into constructive analysis; avoid sleeping/puja here and place Kamdhenu for calm clarity.', 'मंथन व विश्लेषण का क्षेत्र; यहाँ शयन या पूजा टालें और शांति के लिए कामधेनु स्थापित करें।'],
  },
  SE: {
    code: 'SE',
    element: 'fire',
    metal: ['Brass / Copper', 'पीतल / ताँबा'],
    color: ['Red / Pink', 'लाल / गुलाबी'],
    supportiveColor: ['Yellow / Green bridge', 'पीला / हरा सेतु'],
    antiColor: ['Blue / Black', 'नीला / काला'],
    objects: ['Red Flowers, Red Bulb Lamp, Shree Yantra, Rising Red Horses', 'लाल पुष्प, लाल प्रकाश बल्ब, श्रीयंत्र, उछलते लाल घोड़े'],
    action: ['Zone of Agni, cash liquidity & vitality; neutralize any water body or blue tint with copper/green barriers and amber bulb.', 'अग्नि व नकदी प्रवाह का केंद्र; जल या नीले रंग के दोष पर ताँबा, हरा पौधा व लाल/एम्बर बल्ब लगाएँ।'],
  },
  SSE: {
    code: 'SSE',
    element: 'fire',
    metal: ['Brass / Copper', 'पीतल / ताँबा'],
    color: ['Red / Coral', 'लाल / मूंगा रंग'],
    supportiveColor: ['Yellow', 'पीला'],
    antiColor: ['Blue / Black', 'नीला / काला'],
    objects: ['Red Vase with Red Flowers, Warm Red Night Lamp, Hanuman Power Symbol', 'लाल फूलदान व लाल फूल, गर्म लाल लैंप, शक्ति प्रतीक'],
    action: ['Fuels courage & stamina; eliminate dampness or black shades and support Fire cleanly.', 'साहस व ऊर्जा का क्षेत्र; सीलन या काला रंग हटाएँ और संतुलित प्रकाश रखें।'],
  },
  S: {
    code: 'S',
    element: 'fire',
    metal: ['Brass / Copper', 'पीतल / ताँबा'],
    color: ['Red', 'लाल'],
    supportiveColor: ['Yellow', 'पीला'],
    antiColor: ['Blue', 'नीला'],
    objects: ['Panchmukhi Hanuman Frame, Phoenix/Roaring Lion (balanced), Achievement Certificates, Red Elephant', 'पंचमुखी हनुमान जी, सम्मान व प्रमाणपत्र, लाल हाथी या सिंह प्रतीक'],
    action: ['Drives fame, reputation & deep rest; neutralize dark water/blue shades with brass strip and warm illumination.', 'यश, प्रतिष्ठा व गहन विश्राम का क्षेत्र; नीले/जल दोष पर पीतल पट्टी व ऊष्म प्रकाश रखें।'],
  },
  SSW: {
    code: 'SSW',
    element: 'earth',
    metal: ['Copper', 'ताँबा'],
    color: ['Yellow', 'पीला'],
    supportiveColor: ['White', 'सफ़ेद'],
    antiColor: ['Green', 'हरा'],
    objects: ['Yellow Vase, Disposal Bins (tidy), Gentle Acoustic Decor', 'पीला फूलदान, व्यवस्थित अपशिष्ट पात्र, हल्का सजावटी सामान'],
    action: ['Natural disposal zone; well suited for toilet/storage—avoid bedrooms, kitchens, or green plant clusters here.', 'विसर्जन क्षेत्र; शौचालय व अनावश्यक सामग्री हेतु अनुकूल—यहाँ रसोई, शयनकक्ष या हरे पौधे न रखें।'],
  },
  SW: {
    code: 'SW',
    element: 'earth',
    metal: ['Copper / Brass', 'ताँबा / पीतल'],
    color: ['Yellow / Ochre', 'पीला / गेरुआ'],
    supportiveColor: ['White', 'सफ़ेद'],
    antiColor: ['Green / Blue', 'हरा / नीला'],
    objects: ['Golden Family Photo, Lovebirds/Pair Decor, Mountain Scene without Water, Pitra Ancestor Frame', 'सुनहरा पारिवारिक चित्र, लवबर्ड्स युगल, बिना पानी का पर्वत चित्र, पितृ सम्मान चित्र'],
    action: ['Anchor of relationships, skills & wealth retention; treat cuts or green/water presence with copper strip, yellow stone, and solid Earth weight.', 'संबंध, कौशल व स्थिरता का केंद्र; कटाव या हरा/जल दोष पर ताँबे की पट्टी, पीला पत्थर व ठोस भार दें।'],
  },
  WSW: {
    code: 'WSW',
    element: 'space',
    metal: ['Iron / White Metal', 'लोहा / सफ़ेद धातु'],
    color: ['White / Cream', 'सफ़ेद / क्रीम'],
    supportiveColor: ['Yellow', 'पीला'],
    antiColor: ['Red / Bright Green', 'लाल / चमकीला हरा'],
    objects: ['Study Desk, Bookshelves, Kamdhenu, Dolphin/Practice Art, Piggy Bank / Vault', 'अध्ययन मेज़, पुस्तक अलमारी, कामधेनु, बचत पात्र या तिजोरी'],
    action: ['Governs Vidya Abhyas & savings; keep study tools sharp and shield against toilet/red fire intrusion with iron strip & cream tones.', 'विद्या अभ्यास व बचत का क्षेत्र; शौचालय या लाल रंग होने पर लोहे की पट्टी व क्रीम रंग अपनाएँ।'],
  },
  W: {
    code: 'W',
    element: 'space',
    metal: ['Iron / White Metal', 'लोहा / सफ़ेद धातु'],
    color: ['White / Metallic Grey', 'सफ़ेद / स्लेटी'],
    supportiveColor: ['Yellow / Blue', 'पीला / नीला'],
    antiColor: ['Red', 'लाल'],
    objects: ['Village Abundance Art, Brass Tortoise, Round Clock, Ashoka Stupa, White Planter', 'समृद्ध ग्राम दृश्य, कछुआ प्रतीक, गोल घड़ी, अशोक स्तंभ, सफ़ेद गमला'],
    action: ['Manifests gains & profits (Prapti); place heavy archive/vault cleanly and replace harsh reds with calm white/metallic neutrals.', 'लाभ व सिद्धि का क्षेत्र; लाल रंग हटाकर सफ़ेद/मैटेलिक टोन रखें और लक्ष्य-सिद्धि प्रतीक लगाएँ।'],
  },
  WNW: {
    code: 'WNW',
    element: 'space',
    metal: ['Iron / White Metal', 'लोहा / सफ़ेद धातु'],
    color: ['White / Off-white', 'सफ़ेद / मटमैला सफ़ेद'],
    supportiveColor: ['Blue', 'नीला'],
    antiColor: ['Red / Yellow', 'लाल / पीला'],
    objects: ['Grazing Deer Pair, Krishna-Arjuna Geeta Updesh Art, Washing Machine / Detox Utilities', 'हिरण युगल, कृष्ण-अर्जुन उपदेश चित्र, वॉशिंग मशीन आदि निकास उपकरण'],
    action: ['Detoxification zone; good for guest room or laundry—never sleep permanently or study here.', 'तनाव-निकास क्षेत्र; अतिथि कक्ष या लॉन्ड्री हेतु ठीक—स्थायी शयन व अध्ययन यहाँ न रखें।'],
  },
  NW: {
    code: 'NW',
    element: 'space',
    metal: ['Iron / Aluminium', 'लोहा / एल्युमिनियम'],
    color: ['White / Light Grey', 'सफ़ेद / हल्का स्लेटी'],
    supportiveColor: ['Blue', 'नीला'],
    antiColor: ['Red', 'लाल'],
    objects: ['Pair of White Running Horses, Globe, Bank/Institutional Logos, Ashoka Pillar', 'सफ़ेद घोड़ों का युगल, ग्लोब, बैंकिंग/संस्थान प्रतीक, अशोक स्तंभ'],
    action: ['Attracts supportive allies, banking & clients; avoid red/fire clashes and strengthen with silver/white accents.', 'सहयोग, बैंकिंग व ग्राहक सहायता का क्षेत्र; लाल/अग्नि टालें और सफ़ेद/चाँदी टोन बढ़ाएँ।'],
  },
  NNW: {
    code: 'NNW',
    element: 'water',
    metal: ['Aluminium', 'एल्युमिनियम'],
    color: ['Light Blue / Cream', 'हल्का नीला / क्रीम'],
    supportiveColor: ['Green', 'हरा'],
    antiColor: ['Red', 'लाल'],
    objects: ['White Swan/Horses Pair, Soft Jasmine/Floral Vase, Couple Harmony Art', 'श्वेत हंस/घोड़ा युगल, सौम्य पुष्प सज्जा, दांपत्य सौहार्द चित्र'],
    action: ['Governs attraction & emotional charisma; neutralize excessive fiery heat or drains with clean blue-white harmony.', 'आकर्षण व जुड़ाव का क्षेत्र; अति-अग्नि या अवरोध हटाकर स्वच्छ नीले-सफ़ेद संतुलन से पोषित करें।'],
  },
}

export const devtaRemedies: Record<string, DevtaRemedy> = {
  E1: { id: 'E1', treatment: ['Desi cow ghee dish, Bheemseni camphor lamp, Guru/Shiva image, Havan with ghee & shalidhan', 'देसी घी व्यंजन, भीमसेनी कपूर दीप, गुरु/शिव चित्र, शालिधान हवन'], dhatu: ['Gold & Silver', 'सोना व चाँदी'], ratna: ['Crystal Quartz (Sphatik)', 'स्फटिक'], symbol: ['Silver/Crystal Bull (Nandi), Damaru, Peacock feather', 'चाँदी/स्फटिक नंदी, डमरू, मोर पंख'], vanaspati: ['Shami / Amla wood', 'शमी / आँवला'], offering: ['Milk, curd & ghee porridge', 'दूध, दही व घृत अन्न'], color: ['Red', 'लाल'] },
  E2: { id: 'E2', treatment: ['Lotus seeds (Kamalgatta) havan, makhana, cow & calf statue, fresh sprouts, coconut', 'कमलगट्टा हवन, मखाना, गाय-बछड़ा प्रतिमा, अंकुर व नारियल'], dhatu: ['Gold', 'सोना'], ratna: ['Crystal Quartz (Sphatik)', 'स्फटिक'], symbol: ['Cloud artwork, Lotus, Paash', 'मेघ चित्र, कमल, पाश'], vanaspati: ['Turmeric (Haldi)', 'हल्दी'], offering: ['Makhana, wheat, moong & ghee', 'मखाना, गेहूँ, मूँग व घी'], color: ['Yellow', 'पीला'] },
  E3: { id: 'E3', treatment: ['Moon crescent & royal umbrella (Chhatra), ghee havan, white butter, tortoise figure', 'चंद्रमा व छत्र प्रतीक, घृत हवन, मक्खन, कछुआ'], dhatu: ['Gold', 'सोना'], ratna: ['Ruby (Manik)', 'माणिक्य'], symbol: ['Moon, Umbrella, Tortoise', 'चंद्रमा, छत्र, कछुआ'], vanaspati: ['Sandalwood (Chandan)', 'चंदन'], offering: ['Raisins, ghee & milk sweets', 'किशमिश, घी व दुग्ध अन्न'], color: ['Yellow', 'पीला'] },
  E4: { id: 'E4', treatment: ['Ashok pillar, green cardamom, lotus, Panchratna, Panjiri, jasmine/mogra havan', 'अशोक स्तंभ, इलायची, कमल, पंचरत्न, पंजीरी, चमेली-मोगरा हवन'], dhatu: ['Brass', 'पीतल'], ratna: ['Panchratna / Ruby', 'पंचरत्न / माणिक्य'], symbol: ['Vajra, White Elephant, Lotus', 'वज्र, ऐरावत हाथी, कमल'], vanaspati: ['Banyan (Bargad)', 'बरगद'], offering: ['Panjiri, dry fruit & jasmine petals', 'पंजीरी, मेवे व चमेली पुष्प'], color: ['Yellow', 'पीला'] },
  E5: { id: 'E5', treatment: ['Gold/brass Sun & Swastik, Kusha grass, jaggery pua/wheat, red flowers & red sandalwood incense', 'स्वर्ण/पीतल सूर्य व स्वास्तिक, कुशा, गुड़ पुआ, लाल चंदन धूप'], dhatu: ['Gold', 'सोना'], ratna: ['Ruby', 'माणिक्य'], symbol: ['Sun Swastik, Ankush', 'सूर्य स्वास्तिक, अंकुश'], vanaspati: ['Kusha grass / Banyan', 'कुशा / बरगद'], offering: ['Honey, wheat malpua & saffron', 'शहद, मालपुआ व केसर'], color: ['Red', 'लाल'] },
  E6: { id: 'E6', treatment: ['Pure ghee, whole wheat, saffron, Nandi idol, havan with coconut & white sandalwood', 'घी, गेहूँ, केसर, नंदी प्रतिमा, नारियल व सफेद चंदन हवन'], dhatu: ['Copper', 'ताँबा'], ratna: ['Red Quartz', 'लाल स्फटिक'], symbol: ['Akshmala, Sacred Book, Nandi', 'अक्षमाला, ग्रंथ, नंदी'], vanaspati: ['Banyan (Bargad)', 'बरगद'], offering: ['Butter, orange citrus & coconut', 'मक्खन, नारियल व पीले फल'], color: ['White', 'सफ़ेद'] },
  E7: { id: 'E7', treatment: ['White rice with butter & mishri, green parrot art, Makara emblem, whole black urad, coconut', 'सफेद चावल-मक्खन-मिश्री, तोता चित्र, मकर प्रतीक, काली उड़द'], dhatu: ['Copper', 'ताँबा'], ratna: ['Hematite', 'हेमेटाइट'], symbol: ['Makara (mythic crocodile)', 'मकर चिन्ह'], vanaspati: ['Curry leaf (Meethi Neem)', 'मीठा नीम'], offering: ['Fruits, grain & butter coconut', 'फल, अन्न व मक्खन-नारियल'], color: ['Dark Blue', 'गहरा नीला'] },
  E8: { id: 'E8', treatment: ['Shree Yantra, copper pyramid, cow ghee lamp, cloves, urad-jaggery dhoop', 'श्रीयंत्र, ताँबा पिरामिड, गौ-घृत दीपक, लौंग, गुड़-उड़द धूप'], dhatu: ['Copper', 'ताँबा'], ratna: ['Red Quartz', 'लाल स्फटिक'], symbol: ['Danda & Paash', 'दंड व पाश'], vanaspati: ['Haldi / Agarwood', 'हल्दी / अगर'], offering: ['Urad, jaggery & ghee', 'उड़द, गुड़ व घी'], color: ['Dark Blue', 'गहरा नीला'] },
  S1: { id: 'S1', treatment: ['Copper pyramid marked with vermilion Swastik, cow ghee lamp, red sandalwood & Tagar dhoop', 'लाल सिंदूर स्वास्तिक युक्त ताँबा पिरामिड, गौ-घृत दीप, तगर धूप'], dhatu: ['Copper', 'ताँबा'], ratna: ['Diamond / White Sapphire', 'हीरा / सफेद पुखराज'], symbol: ['Copper Shruk / Sheep emblem', 'ताम्र स्रुक् / मेष चिन्ह'], vanaspati: ['Pomegranate / Tagar', 'अनार / तगर'], offering: ['Milk, ghee, roasted gram flour', 'दूध, घी व सत्तू'], color: ['Smoke Red / Grey', 'धूम्र लाल / स्लेटी'] },
  S2: { id: 'S2', treatment: ['Puffed paddy (Dhan ki kheel), red sandalwood & ghee offering', 'धान की खील, लाल चंदन व घृत हवन'], dhatu: ['Copper', 'ताँबा'], ratna: ['Diamond / Quartz', 'हीरा / स्फटिक'], symbol: ['Cow & Calf emblem', 'गाय व बछड़ा'], vanaspati: ['Semal (Silk cotton)', 'सेमल'], offering: ['Red sandalwood paste & ghee', 'लाल चंदन व घी'], color: ['Red', 'लाल'] },
  S3: { id: 'S3', treatment: ['Camphor dhoop, cow ghee lamp, boiled white chickpeas (kabuli chana), rice & carom-til', 'कपूर धूप, गौ-घृत दीप, उबले काबुली चने, काला तिल व अजवायन'], dhatu: ['Copper', 'ताँबा'], ratna: ['Red Coral (Moonga)', 'मूंगा'], symbol: ['Cow statue', 'गो-मूर्ति'], vanaspati: ['Cinnamon bark (Dalchini)', 'दालचीनी'], offering: ['Pure satvik boiled gram & rice (no meat)', 'उबला चना व सात्विक चावल'], color: ['White', 'सफ़ेद'] },
  S4: { id: 'S4', treatment: ['Red pomegranate, sweet honey rice, fresh red flowers, running red horses picture', 'अनार, मधु-मिश्रित चावल, लाल पुष्प व दौड़ते लाल घोड़ों का चित्र'], dhatu: ['Copper', 'ताँबा'], ratna: ['Red Coral (Moonga)', 'मूंगा'], symbol: ['Gada, Trishul, Paash, Elephant', 'गदा, त्रिशूल, पाश, हाथी'], vanaspati: ['Jatamansi', 'जटामांसी'], offering: ['Honey, rice & pomegranate', 'शहद, चावल व अनार'], color: ['Yellow', 'पीला'] },
  S5: { id: 'S5', treatment: ['Clean paneer/curd, copper lamp, asafoetida (heeng) spray water mist', 'ताजा पनीर, ताम्र दीपक, हींग जल छिड़काव (सात्विक शुद्धिकरण)'], dhatu: ['Tin / Copper', 'राँगा / ताँबा'], ratna: ['Coral / Hornblende Quartz', 'मूंगा / हॉर्नब्लेंड'], symbol: ['Paash, Trishul, Iron staff', 'पाश, त्रिशूल, दंड'], vanaspati: ['Peepal / Sacred Fig', 'पीपल'], offering: ['Lima beans, fragrant rice & ghee', 'सेम फली, चावल, घी व धूप'], color: ['Dark Blue', 'गहरा नीला'] },
  S6: { id: 'S6', treatment: ['Tamarind, chrysanthemum flowers, saffron rice, gentle natural itr/fragrance, Vishnu-Krishna image', 'इमली, सेवंती पुष्प, केसर भात, प्राकृतिक इत्र, विष्णु-कृष्ण चित्र'], dhatu: ['Copper', 'ताँबा'], ratna: ['Chalcopyrite', 'चाल्कोपायराइट'], symbol: ['Veena / Danda, Paash, Sword', 'वीणा / दंड, पाश, खड्ग'], vanaspati: ['Agarwood (Agar)', 'अगर'], offering: ['Fragrant rice & agar incense', 'सुगंधित भात व अगर धूप'], color: ['Red', 'लाल'] },
  S7: { id: 'S7', treatment: ['Tidy broom & wiper placement, whole black pepper, Gomti Chakra, sea sand pouch', 'स्वच्छ झाड़ू-वाइपर स्थान, काली मिर्च, गोमती चक्र, समुद्री रेत'], dhatu: ['Brass', 'पीतल'], ratna: ['Pyrite / Black Tourmaline', 'पायराइट / टूमलाइन'], symbol: ['Staff / Protective Danda', 'दंड चिन्ह'], vanaspati: ['Doob grass', 'दूब घास'], offering: ['Black pepper, black sesame & ghee', 'काली मिर्च, काला तिल व घी'], color: ['Black / Dark', 'काला'] },
  S8: { id: 'S8', treatment: ['Eagle emblem, betel leaf, cow dung dhoop, jaggery & dates, cumin & rice curd', 'गरुड़ प्रतीक, पान पत्ता, उपला धूप, गुड़, पिंड खजूर व दही-भात'], dhatu: ['Brass', 'पीतल'], ratna: ['Citrine / Yellow Quartz', 'सिट्रिन / सुनहला'], symbol: ['Akshmala & Knowledge Script', 'अक्षमाला व ग्रंथ'], vanaspati: ['Kasturi herb', 'कस्तूरी'], offering: ['Barley, curd, rice & dates', 'जौ, दही, चावल व खजूर'], color: ['Yellow', 'पीला'] },
  W1: { id: 'W1', treatment: ['Warm khichdi offering, red barley, camphor dhoop, ancestors photo in golden frame', 'खिचड़ी प्रसाद, लाल जौ, कपूर, सुनहरे फ्रेम में पितृ सम्मान चित्र'], dhatu: ['Lead / Brass', 'सीसा / पीतल'], ratna: ['Citrine / Sillimanite', 'सिट्रिन / सिलिमेनाइट'], symbol: ['Golden Pitra frame / lamp', 'स्वर्ण फ्रेम दीप'], vanaspati: ['Agarwood (Agar)', 'अगर'], offering: ['Sesame, rice-pulse khichdi & camphor', 'तिल, खिचड़ी व कपूर'], color: ['Red', 'लाल'] },
  W2: { id: 'W2', treatment: ['Whole walnut & dry ginger, Nandi brass bell, sentinel art, ledger/backup storage', 'अखरोट, सोंठ, नंदी घंटी, द्वारपाल प्रतीक, अभिलेख/बचत पेटिका'], dhatu: ['Brass', 'पीतल'], ratna: ['Yellow Quartz / Citrine', 'सिट्रिन / पीला स्फटिक'], symbol: ['Nandi, Peacock, Kartikeya', 'नंदी, मयूर, कार्तिकेय'], vanaspati: ['Ginger root', 'अदरक'], offering: ['Urad vada, clove & camphor dhoop', 'उड़द बड़ा, लौंग व कपूर'], color: ['Red', 'लाल'] },
  W3: { id: 'W3', treatment: ['Betel root, soaked almonds, urad dal, pair of white swans, structured study corner', 'पान की जड़, बादाम, उड़द दाल, हंस युगल, अध्ययन मेज़'], dhatu: ['Ashtadhatu', 'अष्टधातु'], ratna: ['Lapis Lazuli', 'लाजवर्त'], symbol: ['Ganesh, Kartikeya, Swan', 'गणेश, कार्तिकेय, हंस'], vanaspati: ['Almond / Paan vine', 'बादाम / पान'], offering: ['Modak, black munj & barley', 'मोदक, काली मूँज व जौ'], color: ['White', 'सफ़ेद'] },
  W4: { id: 'W4', treatment: ['White flowers, barley-rice milk kheer, green coriander seeds & chocolates', 'सफेद पुष्प, जौ-दूध की खीर, साबुत धनिया व मीठा प्रसाद'], dhatu: ['Silver', 'चाँदी'], ratna: ['Lapis Lazuli / Fluorite', 'लाजवर्त / फ्लोराइट'], symbol: ['Mace (Gada) & Paash', 'गदा व पाश'], vanaspati: ['Mogra jasmine', 'मोगरा'], offering: ['Milk kheer & white blossoms', 'दूध की खीर व श्वेत पुष्प'], color: ['Red / Off-white', 'लाल / श्वेत'] },
  W5: { id: 'W5', treatment: ['Natural white sweets, whole water coconut, silver circle/vessel charm', 'सफेद मिठाई, पानी वाला नारियल, चाँदी का वृत्त/कलश'], dhatu: ['Silver / Ashtadhatu', 'चाँदी / अष्टधातु'], ratna: ['Gypsum / Fluorite', 'जिप्सम / फ्लोराइट'], symbol: ['Silver Makara, Copper Kalash, Lakshmi', 'चाँदी मकर, ताम्र कलश, लक्ष्मी'], vanaspati: ['Peepal tree', 'पीपल'], offering: ['Kheel, cucumber, kheer & chandan', 'खील, ककड़ी, खीर व धूप'], color: ['White', 'सफ़ेद'] },
  W6: { id: 'W6', treatment: ['Betel nut (Supari), fresh grapes, clean tangy lemon/tamarind rinse (no toxic acid indoor)', 'सुपारी, ताजे अंगूर, स्वच्छ नींबू-इमली शोधन (हानिकारक रसायन टालें)'], dhatu: ['Silver', 'चाँदी'], ratna: ['Gomed (Hessonite)', 'गोमेद'], symbol: ['Throne, Varada Mudra, Sword', 'सिंहासन, वर मुद्रा, खड्ग'], vanaspati: ['Grapes / Sacred herbs', 'द्राक्षा'], offering: ['Rice, sesame & ghee havan', 'चावल, तिल व घी'], color: ['Red & Yellow', 'लाल व पीला'] },
  W7: { id: 'W7', treatment: ['Natural sponge & fresh curry leaves, sesame-rice detoxification, tidy bin cover', 'प्राकृतिक स्पंज, मीठा नीम (कड़ी पत्ता), तिल-चावल शुद्धिकरण'], dhatu: ['Silver', 'चाँदी'], ratna: ['Blue Sapphire / Magnetite', 'नीलम / मैग्नेटाइट'], symbol: ['Brass Deer (detox symbol)', 'पीतल हिरण'], vanaspati: ['Meethi Neem (Curry leaf)', 'मीठा नीम'], offering: ['Sesame, cooked rice & ghee', 'तिल, भात व घी'], color: ['Dark Blue', 'गहरा नीला'] },
  W8: { id: 'W8', treatment: ['Betel nut, jaggery & split black gram; keep movement flow clear without lingering', 'सुपारी, गुड़ व उड़द दाल; स्थान को स्वच्छ व अनावश्यक जमाव से मुक्त रखें'], dhatu: ['Silver', 'चाँदी'], ratna: ['Fluorite / Baryte', 'फ्लोराइट / बैराइट'], symbol: ['Spear / Trishul emblem', 'शूल / भाला'], vanaspati: ['Nutmeg (Jaifal) & Ela', 'जायफल व एला'], offering: ['Nutmeg, barley & ghee', 'जायफल, जौ व घी'], color: ['Yellow', 'पीला'] },
  N1: { id: 'N1', treatment: ['Chironji seeds, clean white rice, green coriander & sarvaushadhi herbal havan', 'चिरौंजी, सफेद चावल, हरा धनिया व सर्वौषधि हवन'], dhatu: ['Gold & Silver', 'सोना व चाँदी'], ratna: ['Blue Sapphire / Apatite', 'नीलम / ऐपेटाइट'], symbol: ['Varada Mudra, Paash, Antelope', 'वर मुद्रा, पाश, मृग'], vanaspati: ['Chirayata & Sarvaushadhi', 'चिरायता व सर्वौषधि'], offering: ['Turmeric rice, kulthi & ghee', 'हल्दी चावल, कुलथी व घी'], color: ['Red', 'लाल'] },
  N2: { id: 'N2', treatment: ['Cinnamon & Nagkesar spice, fresh seasonal fruit & flowers, Silver Lakshmi idol', 'दालचीनी, नागकेसर, ताजे फल-फूल व चाँदी की लक्ष्मी प्रतिमा'], dhatu: ['Silver', 'चाँदी'], ratna: ['Cat’s Eye (Lehsuniya)', 'लहसुनिया'], symbol: ['Mace & Spear emblem', 'मूसल व शूल'], vanaspati: ['Nagkesar & Agar', 'नागकेसर व अगर'], offering: ['Cow milk kheer, nutmeg & nagkesar', 'गौ-दुग्ध खीर, जायफल व नागकेसर'], color: ['Red', 'लाल'] },
  N3: { id: 'N3', treatment: ['Young sprouted wheat grass pots, pure ghee, sweet Shrikhand & white horse figure', 'हरी गेहूँ के जवारे, घी, श्रीखंड व श्वेत अश्व प्रतीक'], dhatu: ['Silver', 'चाँदी'], ratna: ['Serpentine / Emerald green', 'सर्पेन्टाइन'], symbol: ['Ankush, Paash, Gajmukh', 'अंकुश, पाश, गजमुख'], vanaspati: ['Rama Tulsi', 'रामा तुलसी'], offering: ['Shrikhand, curd, wheat & ghee', 'श्रीखंड, दही, गेहूँ व घी'], color: ['Red / Green-white', 'लाल / हरित-श्वेत'] },
  N4: { id: 'N4', treatment: ['Whole green moong, sweet white flowers, crystal pyramid & Vishwakarma / Saraswati grace', 'साबुत हरी मूँग, सफेद पुष्प, क्रिस्टल पिरामिड व सरस्वती चित्र'], dhatu: ['Silver', 'चाँदी'], ratna: ['Green Aventurine / Chrysocolla', 'एवेंच्युरीन'], symbol: ['Saraswati / Mesh Mukh', 'सरस्वती / मेष मुख'], vanaspati: ['Shyama Tulsi', 'श्यामा तुलसी'], offering: ['Moong-rice, jaggery & camphor', 'मूँग-चावल, गुड़ व कपूर'], color: ['Dark Blue', 'गहरा नीला'] },
  N5: { id: 'N5', treatment: ['White lotus, poppy seeds (khaskhas), cow ghee kheer, Gomti Chakra, silver moon/Kalash', 'सफेद कमल, खसखस, खीर, गोमती चक्र, चाँदी का चंद्रमा या कलश'], dhatu: ['Silver / Gold (Ashtadhatu)', 'चाँदी / सोना / पारद'], ratna: ['Pearl (Moti) / Quartz', 'मोती / स्फटिक'], symbol: ['Silver Moon, Mirror, Conch, Lotus', 'चाँदी चंद्रमा, दर्पण, शंख, कमल'], vanaspati: ['Money Plant', 'मनी प्लांट'], offering: ['Kheer, honey, sesame & kamalgatta', 'खीर, शहद, तिल व कमलगट्टा'], color: ['White', 'सफ़ेद'] },
  N6: { id: 'N6', treatment: ['Whole turmeric root, brass lion facing plot, saffron rice & gram sattu', 'गाँठ वाली हल्दी, पीतल का सिंह, केसरिया भात व चना सत्तू'], dhatu: ['Silver / Brass', 'चाँदी / पीतल'], ratna: ['Lapis Lazuli / Kyanite', 'लाजवर्त / कायनाइट'], symbol: ['Spear, Sword, Radish emblem', 'शूल, खड्ग, मृग मुख'], vanaspati: ['Turmeric (Haldi)', 'हल्दी'], offering: ['Gram dal, haldi, sattu & camphor', 'चना दाल, हल्दी, सत्तू व कपूर'], color: ['Dark Blue', 'गहरा नीला'] },
  N7: { id: 'N7', treatment: ['Pure rock candy/sugar, Ganpati image, warm poori & sweet laddu prasad', 'मिश्नी/चीनी, गणपति चित्र, पूड़ी व मोदक लड्डू'], dhatu: ['Silver', 'चाँदी'], ratna: ['Emerald / Green Tourmaline', 'पन्ना / हरित टूमलाइन'], symbol: ['Sword / Shield / Trishul', 'खड्ग / त्रिशूल'], vanaspati: ['Sugarcane', 'गन्ना'], offering: ['Laddu, halwa & gentle dhoop', 'लड्डू, हलवा व धूप'], color: ['Yellow', 'पीला'] },
  N8: { id: 'N8', treatment: ['Glass prism/microscope clarity emblem, green cardamom, white sesame & warm poori', 'काँच प्रिज्म, छोटी इलायची, सफेद तिल व पूड़ी भोग'], dhatu: ['Silver', 'चाँदी'], ratna: ['Quartz / Aventurine', 'स्फटिक / एवेंच्युरीन'], symbol: ['Trishul, Mace, Kalash, Lion-face', 'त्रिशूल, गदा, कलश, सिंहमुख'], vanaspati: ['Rama Tulsi', 'रामा तुलसी'], offering: ['Sesame, green cardamom & ghee', 'तिल, इलायची व घी'], color: ['Yellow', 'पीला'] },
  RU: { id: 'RU', treatment: ['Jaggery & milk kheer, Shiva Trishul symbol, guggul & camphor dhoop', 'गुड़, दूध की खीर, शिव त्रिशूल चिन्ह, गुग्गुल व कपूर धूप'], dhatu: ['Silver', 'चाँदी'], ratna: ['Fluorite / Moonstone', 'फ्लोराइट / मूनस्टोन'], symbol: ['Trishul', 'त्रिशूल'], vanaspati: ['Bilva / Sacred Herbs', 'बिल्व व औषधि'], offering: ['Cooked rice, guggul & camphor', 'भात, गुग्गुल व कपूर'], color: ['Red', 'लाल'] },
  RA: { id: 'RA', treatment: ['Betel nut, nutmeg (jaifal), guggul & urad havan for firm stability', 'सुपारी, जायफल, गुग्गुल व उड़द धूप'], dhatu: ['Silver', 'चाँदी'], ratna: ['Blue Sapphire / Apatite', 'नीलम / ऐपेटाइट'], symbol: ['Trishul', 'त्रिशूल'], vanaspati: ['Nutmeg (Jaifal)', 'जायफल'], offering: ['Urad, camphor & guggul', 'उड़द, कपूर व गुग्गुल'], color: ['Red', 'लाल'] },
  AP: { id: 'AP', treatment: ['Clean copper/silver water Kalash, milk, raw white rice & white water-lily blossoms', 'स्वच्छ जल कलश, दूध, चावल व कुमुद पुष्प'], dhatu: ['Silver', 'चाँदी'], ratna: ['Pearl / Moonstone', 'मोती / कैल्साइट'], symbol: ['Ankush & Water Kalash', 'अंकुश व जल कलश'], vanaspati: ['Water lily (Kumud)', 'कुमुद लता'], offering: ['Turmeric, moong, rice & ghee', 'हल्दी, मूँग, चावल व घी'], color: ['White', 'सफ़ेद'] },
  AV: { id: 'AV', treatment: ['Fresh water pitcher, ginger & dry saunth, pure curd & milk nourishment', 'ताजे जल का घड़ा, अदरक व सोंठ, शुद्ध दही-दूध'], dhatu: ['Silver', 'चाँदी'], ratna: ['Pearl / Gypsum Quartz', 'मोती / सेलेनाइट'], symbol: ['Ankush emblem', 'अंकुश'], vanaspati: ['Mace (Javitri) & Ginger', 'जावित्री व अदरक'], offering: ['Milk, curd, mace & saunth', 'दूध, दही, जावित्री व सोंठ'], color: ['White', 'सफ़ेद'] },
  SA: { id: 'SA', treatment: ['Akhand cow-ghee lamp, mawa peda, doob/kusha grass, fresh Tulsi leaves', 'अखंड गौ-घृत दीप, मावा पेड़ा, दूब/कुशा व तुलसी दल'], dhatu: ['Copper', 'ताँबा'], ratna: ['Yellow Sapphire (Pukhraj) / Red Quartz', 'पुखराज / लाल स्फटिक'], symbol: ['Lotus, Lion, Ankush & Paash', 'कमल, सिंह, अंकुश व पाश'], vanaspati: ['Kusha grass & Tulsi', 'कुशा व तुलसी'], offering: ['Jaggery-milk rice & pure ghee', 'गुड़ भात, खीर व घी'], color: ['Red', 'लाल'] },
  ST: { id: 'ST', treatment: ['Shree Yantra on copper plate, jaggery, pure ghee & rice kheer', 'ताम्र श्रीयंत्र, गुड़, शुद्ध घी व खीर'], dhatu: ['Copper', 'ताँबा'], ratna: ['Yellow Sapphire / Red Jasper', 'पुखराज / लाल जैस्पर'], symbol: ['Lotus, Lion & Ankush', 'कमल, सिंह व अंकुश'], vanaspati: ['Kusha & Gayatri herbs', 'कुशा'], offering: ['Spiced jaggery sweets & camphor', 'गुड़ गुलगुले, घी व कपूर'], color: ['White', 'सफ़ेद'] },
  IN: { id: 'IN', treatment: ['Soaked almonds, cow ghee, fine rice, yellow/white champa flowers & yellow mustard', 'बादाम, गौ-घृत, चावल, चंपा पुष्प व पीली सरसों'], dhatu: ['Brass', 'पीतल'], ratna: ['Diamond / Citrine', 'हीरा / सिट्रिन'], symbol: ['Elephant, Lotus, Kalpavriksha', 'ऐरावत हाथी, कमल, कल्पवृक्ष'], vanaspati: ['Champa flower tree', 'चंपा'], offering: ['Champa petals, moong & yellow mustard', 'चंपा पुष्प, मूँग व पीली सरसों'], color: ['White', 'सफ़ेद'] },
  JA: { id: 'JA', treatment: ['Clean organized kitchen/utility tools, nutmeg, black pepper, laddu & jaggery-ghee', 'व्यवस्थित उपकरण, जायफल, काली मिर्च, लड्डू व गुड़-घी'], dhatu: ['Brass', 'पीतल'], ratna: ['Yellow Sapphire / Pyrite', 'पुखराज / पायराइट'], symbol: ['Lion, Lotus & Ankush', 'सिंह, कमल व अंकुश'], vanaspati: ['Chandan / Nutmeg', 'चंदन / जायफल'], offering: ['Black pepper, ghee & jaggery', 'काली मिर्च, घी व गुड़'], color: ['Red', 'लाल'] },
  BH: { id: 'BH', treatment: ['Flour/grain abundance store, fresh milk & white blossoms, crystal earth anchor', 'अन्न भंडार, ताजा दूध व पुष्प, स्फटिक या हरा रत्न संतुलन'], dhatu: ['Gold & Silver', 'सोना व चाँदी'], ratna: ['Emerald / Green Aventurine', 'पन्ना / हरित स्फटिक'], symbol: ['Lotus & Paash', 'कमल व पाश'], vanaspati: ['Green Tulsi / Grain', 'तुलसी'], offering: ['Kheer, pushp & ghee', 'खीर, पुष्प व घी'], color: ['Red', 'लाल'] },
  AR: { id: 'AR', treatment: ['Sweet kheer, black/white sesame, whole urad & jaggery, Red Ruby Horses / Om banner', 'खीर, तिल, उड़द, शक्कर, ॐ व सात अश्व चित्र'], dhatu: ['Gold', 'सोना'], ratna: ['Red Coral / Ruby / Red Jasper', 'मूंगा / माणिक्य'], symbol: ['Om, Lion, Seven Horses banner', 'ॐ, सिंह व सप्त-अश्व ध्वज'], vanaspati: ['Sesame (Til)', 'तिल'], offering: ['Black sesame, urad & camphor', 'काला तिल, उड़द व कपूर'], color: ['Red', 'लाल'] },
  VI: { id: 'VI', treatment: ['Red roses, lit cow-ghee earthen diya (Mitti deepak), tilted curd & rice offering', 'लाल गुलाब, मिट्टी के दीये में गौ-घृत दीप, तिल-दही-भात'], dhatu: ['Gold & Brass', 'सोना व पीतल'], ratna: ['Cat’s Eye / Calcite', 'लहसुनिया / कैल्साइट'], symbol: ['Ankush & Paash', 'अंकुश व पाश'], vanaspati: ['Sesame (Til)', 'तिल'], offering: ['Til, curd, rice & rose petals', 'तिल, दही, चावल व गुलाब'], color: ['White', 'सफ़ेद'] },
  MI: { id: 'MI', treatment: ['Warm Puran Poli / Malpua sweet bread, fragrant rice, green doob grass & honey', 'पूरन पोली / मालपुआ, चावल, हरी दूब व मधु'], dhatu: ['Silver', 'चाँदी'], ratna: ['Blue Sapphire / Lapis Lazuli', 'नीलम / लाजवर्त'], symbol: ['Paash & Ankush', 'पाश व अंकुश'], vanaspati: ['Doorva (Doob) grass', 'दूर्वा घास'], offering: ['Ghee, milk, doob & rice', 'घी, दूध, दूर्वा व चावल'], color: ['White', 'सफ़ेद'] },
  BR: { id: 'BR', treatment: ['Open airy center, saffron-milk sprinkle, Nav-Dhanya, 9 Tridhatu pyramids + 1–5 kg Quartz + Gomti Chakra aligned 0°', 'खुला केंद्र, केसर-दुग्ध छिड़काव, नवधान्य, 9 त्रिधातु पिरामिड + 1–5 किग्रा स्फटिक + गोमती चक्र (0° उत्तर संरेखित)'], dhatu: ['Gold & Ashtadhatu', 'सोना व अष्टधातु'], ratna: ['Crystal Quartz & Panchratna', 'स्फटिक व पंचरत्न'], symbol: ['Swan (Hans), Lotus, Kamandal', 'हंस, कमल व कमंडल'], vanaspati: ['Rama Tulsi & Nav-Dhanya', 'रामा तुलसी व नवधान्य'], offering: ['Cow milk kheer, honey & camphor ghee', 'गौ-दुग्ध खीर, मधु व कपूर घी'], color: ['Golden Yellow / Pure White', 'सुनहरा पीला / शुद्ध श्वेत'] },
}

export const essentialOils: EssentialOilRule[] = [
  {
    id: 'universal',
    name: ['Universal Oil', 'यूनिवर्सल ऑयल'],
    where: ['Outside wrong-zone toilet thresholds, NE/Center kitchen beside burner, SW/S water tank (facing center), septic tank outflow', 'गलत ज़ोन शौचालय की चौखट के बाहर, ईशान/ब्रह्मस्थान रसोई में बर्नर के पास, गलत जल टंकी (केंद्र की ओर) व सेप्टिक आउटलेट पर'],
    placement: ['Apply clean drops along outer threshold or floor band toward Brahmasthan.', 'चौखट के बाहर या ब्रह्मस्थान की ओर लक्षित तल पर बिंदु लगाएँ।'],
    avoid: ['Do not substitute Direction Oil directly inside active WC drainage lines.', 'शौचालय की नाली या सीट पर दिशा ऑयल न लगाएँ।'],
  },
  {
    id: 'toilet',
    name: ['Toilet Oil', 'टॉयलेट ऑयल'],
    where: ['Inside defective-zone toilet next to WC seat, under kitchen sink, and at wastewater inlet into septic tank', 'गलत दिशा के शौचालय में सीट के पास, रसोई सिंक के नीचे व सेप्टिक टैंक इनलेट पर'],
    placement: ['Seal downward drain disturbance locally alongside proper zone metal strip.', 'संबंधित दिशा धातु पट्टी के साथ स्थानीय जल-दोष शांत करने हेतु उपयोग करें।'],
    avoid: ['Never apply positive Direction Oil inside a toilet room.', 'शौचालय के भीतर सकारात्मक दिशा ऑयल का प्रयोग न करें।'],
  },
  {
    id: 'stopper',
    name: ['Stopper Oil', 'स्टॉपर ऑयल'],
    where: ['Wrong-zone non-NE kitchen floor beneath cooking stance, defective entrance threshold, and adverse Vithi Shoola / cut boundary', 'ईशान से इतर गलत रसोई में चूल्हे के नीचे फर्श पर, दोषपूर्ण द्वार व प्रतिकूल वीथी शूल सीमा पर'],
    placement: ['Use to pause draining or conflicting directional activity before shifting fixtures.', 'ऊर्जा क्षय या दोषपूर्ण गति को तुरंत रोकने हेतु चौखट/फर्श पर लगाएँ।'],
    avoid: ['Do not place in auspicious active entryways (`N3-N4, E3-E4, S3-S4, W3-W4`).', 'शुभ मुख्य द्वारों (`N3-N4, E3-E4, S3-S4, W3-W4`) पर न लगाएँ।'],
  },
  {
    id: 'center',
    name: ['Center Oil', 'सेंटर ऑयल'],
    where: ['Brahmasthan plot center (floor point) and outer wall facing center when rooms encroach center', 'ब्रह्मस्थान के केंद्र बिंदु पर व केंद्र घेरने वाली दीवार के बाहरी भाग पर'],
    placement: ['Re-harmonizes the central hub of all 5 elements without heavy weight.', 'बिना भारी निर्माण के पाँचों तत्वों के केंद्रीय संधि-बिंदु को संतुलित करता है।'],
    avoid: ['Keep center floor clean and free of clutter after applying.', 'केंद्र स्थान को अव्यवस्था और भारी सामान से मुक्त रखें।'],
  },
  {
    id: 'opener',
    name: ['Opener Oil (Bhuwali Direction Oil)', 'ओपनर ऑयल (भुवाली दिशा ऑयल)'],
    where: ['Two base dots at owner shoulder height along an auspicious zone wall when no physical door exists there', 'जब शुभ दिशा में वास्तविक द्वार संभव न हो तब स्वामी के कंधे की ऊँचाई पर दो आधार बिंदु'],
    placement: ['Forms the twin base vertices of an upright virtual-entry triangle paired with Booster Oil above.', 'बूस्टर ऑयल के साथ ऊपर त्रिकोण बनाकर आभासी शुभ प्रवेश सक्रिय करता है।'],
    avoid: ['Do not open two virtual entries directly facing each other (`E+W` or `N+S`).', 'आमने-सामने दो वर्चुअल एंट्री न बनाएँ (`E+W` या `N+S` टालें)।'],
  },
  {
    id: 'booster',
    name: ['Booster Oil', 'बूस्टर ऑयल'],
    where: ['Upper apex above twin Opener Oil points and shrunken/low-area beneficial zones (`zoneAreas < 4.5%`)', 'दोनों ओपनर बिंदुओं के ऊपर शीर्ष बिंदु पर तथा कमज़ोर/कम क्षेत्रफल वाले शुभ ज़ोन में'],
    placement: ['Strengthens beneficial inflow and uplifts weak zones detected on the Bhoomi Vibhajan chart.', 'भूमि विभाजन चार्ट में कमज़ोर दिखने वाले शुभ ज़ोन की ऊर्जा बढ़ाता है।'],
    avoid: ['Never boost an adverse zone containing an untreated toilet or septic tank.', 'बिना उपचारित शौचालय वाले अशुभ ज़ोन को बूस्ट न करें।'],
  },
  {
    id: 'emf',
    name: ['EMF Oil', 'ईएमएफ ऑयल'],
    where: ['Main distribution panel, inverter battery corner, WiFi router, HVAC outdoor unit, and external pylon/transformer wall', 'मुख्य बिजली बोर्ड, इन्वर्टर, वाई-फ़ाई राउटर, एसी या बाहरी ट्रांसफार्मर वाली दीवार पर'],
    placement: ['Applied direction-independently near man-made electromagnetic interference.', 'मानव-निर्मित विद्युत-चुंबकीय विकिरण को शांत करने हेतु किसी भी दिशा में उपयोग।'],
    avoid: ['Still keep bed headboards at least 1.5–2 ft away from heavy live panels.', 'शयन सिरहाने को भारी विद्युत पैनल से सुरक्षित दूरी पर ही रखें।'],
  },
  {
    id: 'dir_ne_water_air',
    name: ['North / NE / East Direction Oil', 'उत्तर / ईशान / पूर्व दिशा ऑयल'],
    where: ['Clean chest-height outer wall markers along `N`, `NNE`, `NE`, `ENE`, `E` perimeter in balanced plots', 'संतुलित भूखंड में उत्तर, ईशान व पूर्व सीमा की दीवारों पर वक्ष-ऊँचाई पर'],
    placement: ['Reinforces health (`NNE`), mental clarity (`NE`), opportunities (`N`), and social reach (`E`).', 'स्वास्थ्य, स्पष्टता, अवसर और सामाजिक संपर्क को प्रबल करता है।'],
    avoid: ['Do not place inside bathrooms or behind heavy dark metal cabinets.', 'स्नानघर या भारी गहरे लोहे की अलमारी के पीछे न लगाएँ।'],
  },
  {
    id: 'dir_se_sw_w_nw',
    name: ['SE / South / SW / West / NW Direction Oil', 'आग्नेय / दक्षिण / नैऋत्य / पश्चिम / वायव्य दिशा ऑयल'],
    where: ['Perimeter balance along Fire (`SE–S`), Earth (`SW`), and Space (`W–NW`) zones away from toilets', 'अग्नि, पृथ्वी व आकाश दिशाओं की शुद्ध दीवारों पर संतुलन हेतु'],
    placement: ['Harmonizes cash liquidity (`SE`), fame (`S`), stability (`SW`), profits (`W`), and banking support (`NW`).', 'नकदी, यश, स्थायित्व, लाभ व सहयोगी संबंधों का संतुलन करता है।'],
    avoid: ['Pair with corrective bridge colors first if conflicting elements occupy the zone.', 'विरोधी तत्व उपस्थित होने पर पहले तत्व-सेतु रंग/धातु से सुधार करें।'],
  },
  {
    id: 'bhumi_water',
    name: ['Land Energizing Water (Bhumi Shuddhi Water)', 'भूमि शुद्धि जल (एनर्जाइजिंग वॉटर)'],
    where: ['3×3 inch perimeter plinth channel under main mother wall sealed above and below with lime powder', 'मुख्य बाहरी दीवार के नीचे 3×3 इंच नाली में ऊपर-नीचे चूने की परत के मध्य'],
    placement: ['Used during new foundation / flooring renovation to energize plot perimeter continuously.', 'नए निर्माण या फर्श नवीनीकरण में संपूर्ण भूखंड सीमा को ऊर्जावान बनाने हेतु।'],
    avoid: ['Keep waterproofed against standing water ingress so the channel preserves efficacy.', 'पानी के रिसाव से सुरक्षित रखें ताकि परत की क्षमता बनी रहे।'],
  },
]

export const remedyGuides: RemedyGuide[] = [
  {
    id: 'mirrors',
    title: ['Mirrors & Reflection Rules', 'दर्पण (मिरर) नियम व स्थापन'],
    summary: ['A mirror acts as a Water element multiplier—expanding whichever direction it sits on.', 'दर्पण जल तत्व का विस्तारक है—जिस दिशा में लगता है उस ज़ोन का प्रतीकात्मक विस्तार करता है।'],
    points: [
      ['East & North walls are auspicious: place neat clean mirrors here to welcome Water & Air energy.', 'पूर्व व उत्तर दीवार पर दर्पण शुभ है—यह जल और वायु ऊर्जा का विस्तार करता है।'],
      ['Never place large mirrors on South, South-West (acts like an artificial SW cut), South-East (cools Fire), West or North-West walls.', 'दक्षिण, नैऋत्य (कृत्रिम कटाव जैसा प्रभाव), आग्नेय (अग्नि शांत होना), पश्चिम या वायव्य में बड़ा दर्पण टालें।'],
      ['Round or oval shapes stay neutral on clean light walls; keep mirrors out of direct view facing the sleeping bed or kitchen gas burner.', 'गोल या अंडाकार दर्पण सौम्य रहते हैं; पलंग या गैस चूल्हे का प्रतिबिंब दर्पण में न दिखने दें।'],
      ['Keep floor mirrors out of Brahmasthan; a lightweight mirror angled/mounted discreetly on a constricted center ceiling can visually relieve congestion.', 'ब्रह्मस्थान फर्श पर दर्पण न रखें; संकुचित केंद्र की छत पर हल्का दर्पण स्थान-विस्तार में सहायक हो सकता है।'],
    ],
  },
  {
    id: 'curtains',
    title: ['Curtains, Blinds & Soft Furnishings', 'पर्दे व रंग-संयोजन नियम'],
    summary: ['Use textiles to supply supportive element colors without repainting walls.', 'बिना दीवार तोड़े या दोबारा रंगे तत्व-अनुकूल रंग जोड़ने का सरल माध्यम पर्दे हैं।'],
    points: [
      ['North, NNE & NE (`Water`): Sky blue, aqua grey, crisp off-white or cream sheer drapes (avoid heavy fiery reds or muddy yellow curtains).', 'उत्तर व ईशान (`जल`): आसमानी नीला, क्रीम या हल्का सफ़ेद रंग चुनें; गहरे लाल या पीले पर्दे टालें।'],
      ['ENE, East & ESE (`Air`): Mint green, pastel sage, leaf cream (avoid stark metallic grey/silver darks in East).', 'पूर्व (`वायु`): हल्का हरा, पिस्ता या क्रीम रंग उपयुक्त है; गहरा स्लेटी टालें।'],
      ['SE, SSE & South (`Fire`): Warm terracotta, peach, soft coral or rose accents (keep dark navy or pure black curtains out of SE).', 'आग्नेय व दक्षिण (`अग्नि`): हल्का लाल, पीच या मूंगा रंग चुनें; नीला या काला रंग न लगाएँ।'],
      ['SSW & SW (`Earth`) and WSW–NW (`Space`): Mustard/ochre cream in `SW`; serene off-white, ivory or pearl grey in `W/NW` (keep bright red off NW/W).', 'नैऋत्य (`पृथ्वी`) में पीला/क्रीम तथा पश्चिम-वायव्य (`आकाश`) में श्वेत/आइवरी या हल्का ग्रे चुनें; लाल टालें।'],
    ],
  },
  {
    id: 'symbols',
    title: ['Sacred Symbols, Swastik & Mandne', 'शुभ प्रतीक, स्वास्तिक व मांडणे'],
    summary: ['Traditional geometric glyphs and natural motifs anchor zone psychology calmly.', 'पारंपरिक शुभ चिन्ह व लोक-कला मांडणे दिशा की ऊर्जा को सकारात्मक दिशा देते हैं।'],
    points: [
      ['Draw or mount right-handed vermilion, turmeric, brass or silver Swastik on auspicious entrances (`N3–N4, E3–E4, S3–S4, W3–W4`) and Puja walls.', 'शुभ द्वारों पर कुमकुम, हल्दी, पीतल या चाँदी का दाहिनावर्ती स्वास्तिक अंकित करें।'],
      ['Traditional seasonal Mandne / Rangoli outside thresholds welcomes balanced Prana; clean dried or broken symbols promptly.', 'मुख्य चौखट के बाहर शुभ अवसरों पर मांडणे व रंगोली ऊर्जा बढ़ाते हैं; टूटे या फीके चिन्ह हटाएँ।'],
      ['Match art motifs cleanly to zone purpose: Seven Running White Horses (`E/N` facing inward), Kamdhenu (`ESE/E`), Lovebirds/Golden Family Frame (`SW`), Village Harvest/Round Clock (`W`).', 'दिशा अनुसार चित्र लगाएँ: दौड़ते सात अश्व (`पूर्व/उत्तर`), कामधेनु (`ESE`), पारिवारिक स्वर्ण चित्र (`SW`), गोल घड़ी (`पश्चिम`)।'],
      ['Avoid aggressive war scenes, thorny cacti, lonely grieving art, and broken clocks indoors.', 'घर में युद्ध, हिंसक पशु, काँटेदार पौधे, उदासी दर्शाने वाले चित्र या बंद घड़ियाँ न रखें।'],
    ],
  },
  {
    id: 'mandirYantra',
    title: ['Mandir (Puja) & Yantra Protocol', 'मंदिर वास्तु व यंत्र स्थापना'],
    summary: ['Sacred spaces demand clear directional gaze, side symmetry, and 0° true North alignment.', 'पूजा कक्ष व यंत्र की दिशा, पार्श्व संतुलन और 0° संरेखण अत्यंत महत्वपूर्ण हैं।'],
    points: [
      ['Place Mandir cleanly in `NE` (`Ishaan`), `N` or `E`; face devotees East or North (idols look West/South, or mild NE gaze for Shakti forms). Avoid toilets/stairs above or sharing the idol back-wall.', 'मंदिर ईशान, उत्तर या पूर्व में बनाएँ; साधक का मुख पूर्व या उत्तर रहे। शौचालय या सीढ़ी मूर्ति की पिछली दीवार या ऊपर न हो।'],
      ['Prevent *Bhuja Dosha*: keep balanced open space on left and right sides around the sanctum platform rather than cramming one corner tight.', 'भुजा दोष से बचें: मंदिर के दोनों ओर संतुलित खुला स्थान छोड़ें, किसी एक कोने में दबाकर न रखें।'],
      ['Place Akhand Deepak safely in the South-East of the temple alcove; store sacred books/puja items neatly in South-West/North-West cabinet.', 'पूजा कक्ष के भीतर दीपक आग्नेय कोने में व ग्रंथ/सामग्री नैऋत्य या वायव्य में व्यवस्थित रखें।'],
      ['Align copper/gold-plated Shree Yantra (`SE` for wealth or `NE` for clarity) and Vastu Purusha / Matsya Yantra square to `0°` True North.', 'श्रीयंत्र व वास्तु पुरुष यंत्र को कम्पास से 0° उत्तर के अनुरूप स्थापित करें।'],
    ],
  },
  {
    id: 'mercury',
    title: ['Parad / Mercury Method & Safety Warning', 'पारद (मर्करी) नियम व स्वास्थ्य चेतावनी'],
    summary: ['Classical texts regulate sealed subsurface use strictly; raw liquid mercury poses severe health hazards.', 'शास्त्रों में पारद प्रयोग के कठोर निषेध व नियम हैं; तरल पारा स्वास्थ्य के लिए अत्यंत विषाक्त होता है।'],
    points: [
      ['Strictly prohibited zones: NEVER insert into `NNE`, `NE`, `ENE`, `Brahmasthan` center, or `Atimara` points—and NEVER near dugwells, borewells, groundwater, or domestic water lines.', 'निषिद्ध स्थान: NNE, NE, ENE, ब्रह्मस्थान व अतिमर्म में कदापि न डालें—और कुएँ, बोरवेल या पेयजल स्रोतों के पास पूर्णतः वर्जित है।'],
      ['Avoid performing placement rituals on Tuesdays or Saturdays; limit earth placement strictly to outer corners (`SW/S/W` perimeter soil only where safe).', 'मंगलवार व शनिवार को यह प्रयोग टालें; केवल बाहरी भू-सीमा के सुरक्षित भागों तक सीमित रखें।'],
      ['SAFETY NOTICE: Elemental liquid mercury emits toxic vapors and contaminates groundwater. Never handle bare liquid mercury—even with masks/gloves; only sealed solid *Parad* cones/biotite-encased brass-copper assemblies or modern non-toxic copper/quartz helix alternatives should be handled safely by adults wearing PPE.', 'चेतावनी: तरल पारा अत्यंत विषैला है और भूजल व श्वास को गंभीर हानि पहुँचाता है। खुला तरल पारा कभी न छुएँ—केवल सीलबंद ठोस पारद शंकु या सुरक्षित तांबा/स्फटिक विकल्प का ही सावधानी से उपयोग करें।'],
    ],
  },
  {
    id: 'flagsUsara',
    title: ['Vastu Flags (Dhwaj) & Cyclical Usara', 'वास्तु ध्वज (झंडा) व उसारा शुद्धिकरण'],
    summary: ['Roof-mounted directional flags uplift weak outer boundaries; Usara clears accumulated energetic heaviness.', 'ध्वज बाहरी कमज़ोर सीमा को ऊँचा उठाता है और उसारा नियमित ऊर्जा शुद्धि करता है।'],
    points: [
      ['Standard classical flag proportion is `1 : 1.5` (height : fly) sewn from clean breathable cotton cloth on seasoned Sheesham, Khair or solid timber pole.', 'ध्वज का शास्त्रीय अनुपात `1 : 1.5` (चौड़ाई : लंबाई) सूती वस्त्र और शीशम/खैर या मजबूत काष्ठ दंड पर होना चाहिए।'],
      ['Rooftop anchor priority: `SW` corner highest, then `South` or `West`. Use a Golden Yellow flag to offset `SW` cuts/low height, Panchtatva 5-stripe flag for multi-zone harmonization, or serene White flag near wells/clinics.', 'स्थापना प्राथमिकता: नैऋत्य (SW), फिर दक्षिण या पश्चिम। नैऋत्य दोष में सुनहरा पीला ध्वज, समग्र संतुलन हेतु पंचतत्व 5-रंगी ध्वज व औषधालय/जल के पास श्वेत ध्वज लगाएँ।'],
      ['Perform *Usara* (energetic sweeping/clearing) cyclically on Saturday, Sunday or Tuesday—gliding cleanly downward top-to-bottom from walls/corners to clear stagnant charge.', 'सप्ताह में शनिवार, रविवार या मंगलवार को ऊपर से नीचे की ओर उसारा करने से दीवारों व कोनों की जड़ता शांत होती है।'],
    ],
  },
]

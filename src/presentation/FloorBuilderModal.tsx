import { Hammer, LayoutGrid } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  PLOT_PRESETS,
  buildTemplateFloorPlan,
  type FloorTemplateId,
  type PlotFacing,
} from '../core/floorPlan'
import type { Property } from '../core/vastu'
import type { Lang } from '../data/terms'

type Props = {
  lang: Lang
  initialClient: string
  industrial: boolean
  onCreate: (property: Property) => void
}

export function FloorBuilderModal({ lang, initialClient, industrial, onCreate }: Props) {
  const { t } = lang
  const [name, setName] = useState('')
  const [client, setClient] = useState(initialClient)
  const [widthFt, setWidthFt] = useState('30')
  const [heightFt, setHeightFt] = useState('50')
  const [facing, setFacing] = useState<PlotFacing>('E')
  const [template, setTemplate] = useState<FloorTemplateId>(industrial ? 'office' : '2bhk')

  const w = Math.max(1, Math.min(10000, Number(widthFt) || 30))
  const h = Math.max(1, Math.min(10000, Number(heightFt) || 50))
  const areaSqFt = Math.round(w * h)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const built = buildTemplateFloorPlan({
      template,
      facing,
      widthFt: w,
      heightFt: h,
      name: name.trim() || t('Custom Floor Plan', 'नया फ़्लोर मैप'),
      client: client.trim(),
      industrial: industrial || template === 'office',
      hi: lang.hi,
    })
    onCreate(built)
  }

  const facings: { id: PlotFacing; label: [string, string] }[] = [
    { id: 'N', label: ['North (N)', 'उत्तर (N)'] },
    { id: 'E', label: ['East (E)', 'पूर्व (E)'] },
    { id: 'S', label: ['South (S)', 'दक्षिण (S)'] },
    { id: 'W', label: ['West (W)', 'पश्चिम (W)'] },
  ]

  const templates: { id: FloorTemplateId; title: [string, string]; desc: [string, string] }[] = [
    { id: 'empty', title: ['Empty grid', 'खाली नक्शा'], desc: ['Blank scaled plot', 'केवल नाप वाला भूखंड'] },
    { id: '1bhk', title: ['1 BHK', '1 BHK घर'], desc: ['Hall, kitchen, bed, puja', 'हॉल, रसोई, कक्ष, पूजा'] },
    { id: '2bhk', title: ['2 BHK', '2 BHK घर'], desc: ['2 beds, hall, dining, puja', '2 कक्ष, हॉल, भोजन, पूजा'] },
    { id: '3bhk', title: ['3 BHK', '3 BHK घर'], desc: ['3 beds, study, store, hall', '3 कक्ष, अध्ययन, भंडार'] },
    {
      id: 'office',
      title: ['Office / Factory', 'कार्यालय / उद्योग'],
      desc: ['Director, accounts, staff, store', 'निदेशक, लेखा, स्टाफ, माल'],
    },
  ]

  return (
    <form className="editor vs-form fb-form" onSubmit={handleSubmit}>
      <div className="split">
        <label>
          {t('Property / Floor Map name', 'संपत्ति / फ़्लोर मैप का नाम')}
          <input
            type="text"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('e.g. Plot 14 Floor Map', 'जैसे, भूखंड 14 फ़्लोर मैप')}
          />
        </label>
        <label>
          {t('Client (optional)', 'क्लाइंट (वैकल्पिक)')}
          <input type="text" maxLength={80} value={client} onChange={(e) => setClient(e.target.value)} />
        </label>
      </div>

      <div className="fb-section">
        <span className="fb-label">{t('Quick plot sizes', 'प्रचलित भूखंड नाप')}</span>
        <div className="fb-chips">
          {PLOT_PRESETS.map((preset) => {
            const active = Number(widthFt) === preset.widthFt && Number(heightFt) === preset.heightFt
            return (
              <button
                key={preset.label}
                type="button"
                className="fb-chip"
                aria-pressed={active}
                onClick={() => {
                  setWidthFt(String(preset.widthFt))
                  setHeightFt(String(preset.heightFt))
                }}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="split">
        <label>
          {t('Plot Width / Frontage (ft)', 'चौड़ाई (फ़ुट)')}
          <input
            type="number"
            min={5}
            max={10000}
            step="0.5"
            required
            value={widthFt}
            onChange={(e) => setWidthFt(e.target.value)}
          />
        </label>
        <label>
          {t('Plot Depth / Length (ft)', 'लंबाई / गहराई (फ़ुट)')}
          <input
            type="number"
            min={5}
            max={10000}
            step="0.5"
            required
            value={heightFt}
            onChange={(e) => setHeightFt(e.target.value)}
          />
        </label>
      </div>

      <p className="fb-area-readout">
        {t('Scaled plot area:', 'नाप के अनुसार क्षेत्रफल:')} <strong>{areaSqFt.toLocaleString()} ft²</strong> (
        {w}′ × {h}′)
      </p>

      <div className="fb-section">
        <span className="fb-label">{t('Plot facing / Main entrance wall (North up)', 'मुख्य द्वार की दिशा (उत्तर ऊपर)')}</span>
        <div className="fb-chips">
          {facings.map((f) => (
            <button
              key={f.id}
              type="button"
              className="fb-chip"
              aria-pressed={facing === f.id}
              onClick={() => setFacing(f.id)}
            >
              {t(...f.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="fb-section">
        <span className="fb-label">
          <LayoutGrid size={15} />
          {t('Starting floor layout', 'प्रारंभिक नक्शा प्रारूप')}
        </span>
        <div className="fb-templates">
          {templates.map((item) => (
            <button
              key={item.id}
              type="button"
              className="fb-template-card"
              aria-pressed={template === item.id}
              onClick={() => setTemplate(item.id)}
            >
              <strong>{t(...item.title)}</strong>
              <small>{t(...item.desc)}</small>
            </button>
          ))}
        </div>
      </div>

      <button type="submit" className="primary">
        <Hammer size={17} />
        {t('Create & Open Floor Builder', 'फ़्लोर मैप बनाएँ और संपादित करें')}
      </button>
    </form>
  )
}

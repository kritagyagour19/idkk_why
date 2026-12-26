import { Compass, Download, MapPin, RotateCcw, TriangleAlert, Upload } from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  buildGeoPlot,
  exportKml,
  parseKml,
  projectLatLonToFrame,
  suggestCornersFromPolygon,
  unzipKmz,
  zoneAreas,
  type CornerSuggestion,
  type KmlOverlay,
  type ParsedKml,
} from '../core/kml'
import { labelUse } from '../core/plan'
import type { Inspection, Property } from '../core/vastu'
import type { Lang } from '../data/terms'
import { activities, type Activity } from '../data/vastu'
import { ZoneBars } from './ZoneBars'

type Props = {
  property: Property
  checks: Inspection[]
  lang: Lang
  printZoneBars: boolean
  onTogglePrintZoneBars: (enabled: boolean) => void
  onImportGeo: (patch: Partial<Property>, overlayDataUrl?: string) => void
  onApplyCorners: (corners: CornerSuggestion['corners'], westCut: boolean) => void
  onAddRooms: (rooms: { use: Activity; name: string; at: { x: number; y: number } }[]) => void
  onClearGeo: () => void
  onNotice: (msg: string) => void
  onError: (msg: string) => void
}

type PendingPin = {
  name: string
  x: number
  y: number
  use: Activity
  selected: boolean
}

function guessMime(name: string): string {
  const lower = name.toLowerCase()
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.webp')) return 'image/webp'
  return 'image/png'
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read overlay image'))
    reader.readAsDataURL(blob)
  })
}

async function bakeOverlayImage(
  bytes: Uint8Array,
  mime: string,
  ov?: KmlOverlay,
): Promise<{ dataUrl: string; dims?: { width: number; height: number } }> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy.buffer], { type: mime })
  if (!ov || Math.abs(ov.rotation) < 0.05 || typeof document === 'undefined') {
    return { dataUrl: await readAsDataUrl(blob) }
  }
  const objUrl = URL.createObjectURL(blob)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode KMZ ground overlay'))
      el.src = objUrl
    })
    const maxDim = 1400
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))
    const rad = (-ov.rotation * Math.PI) / 180
    const outW = Math.max(1, Math.round(Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))))
    const outH = Math.max(1, Math.round(Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad))))
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) return { dataUrl: await readAsDataUrl(blob), dims: { width: w, height: h } }
    ctx.translate(outW / 2, outH / 2)
    ctx.rotate(rad)
    ctx.drawImage(img, -w / 2, -h / 2, w, h)
    return { dataUrl: canvas.toDataURL('image/png'), dims: { width: outW, height: outH } }
  } finally {
    URL.revokeObjectURL(objUrl)
  }
}

export function EarthTools({
  property,
  checks,
  lang,
  printZoneBars,
  onTogglePrintZoneBars,
  onImportGeo,
  onApplyCorners,
  onAddRooms,
  onClearGeo,
  onNotice,
  onError,
}: Props) {
  const { t } = lang
  const inputRef = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<ParsedKml | null>(null)
  const [polyIndex, setPolyIndex] = useState(0)
  const [overlayUrl, setOverlayUrl] = useState<string | undefined>(undefined)
  const [overlayDims, setOverlayDims] = useState<{ width: number; height: number } | undefined>(undefined)
  const [centroidOutside, setCentroidOutside] = useState(false)
  const [pins, setPins] = useState<PendingPin[]>([])
  const [busy, setBusy] = useState(false)

  const industrial = Boolean(property.site?.industrial)
  const geo = property.geo

  const areas = useMemo(() => {
    if (!geo?.boundary || geo.boundary.length < 3) return []
    const center = property.plan === 'geo' ? property.center : geo.geoOrigin
    return zoneAreas(
      geo.boundary,
      geo.holes ?? [],
      center,
      property.aspect || geo.frameWidthFt / Math.max(1e-3, geo.frameHeightFt),
      geo.frameWidthFt,
      geo.frameHeightFt,
    )
  }, [geo, property.plan, property.center, property.aspect])

  const cornerGuess = useMemo(() => {
    if (!geo?.boundary || geo.boundary.length < 3) return null
    const guess = suggestCornersFromPolygon(geo.boundary, geo.holes ?? [], geo.frameWidthFt, geo.frameHeightFt)
    const count = Object.keys(guess.corners).length + (guess.westCut ? 1 : 0)
    return count > 0 ? guess : null
  }, [geo])

  function applyParsedSelection(
    doc: ParsedKml,
    idx: number,
    imgUrl?: string,
    dims?: { width: number; height: number },
  ) {
    const built = buildGeoPlot(doc, { polygonIndex: idx, overlayDims: dims })
    setCentroidOutside(built.centroidOutside)
    onImportGeo(
      {
        plan: 'geo',
        north: 0,
        center: built.geo.geoOrigin,
        aspect: built.aspect,
        geo: built.geo,
        size: built.autoSize ?? property.size,
      },
      imgUrl,
    )
    const mappedPins: PendingPin[] = doc.points.map((pt) => {
      const frame = projectLatLonToFrame(pt.lat, pt.lon, built.geo)
      const guessed = labelUse(pt.name, industrial) ?? 'hall'
      return {
        name: pt.name,
        x: Math.max(0.02, Math.min(0.98, frame.x)),
        y: Math.max(0.02, Math.min(0.98, frame.y)),
        use: guessed,
        selected: true,
      }
    })
    setPins(mappedPins)
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    onError('')
    try {
      let kmlText = ''
      let bakedUrl: string | undefined
      let bakedDims: { width: number; height: number } | undefined
      let images = new Map<string, Uint8Array>()

      if (file.name.toLowerCase().endsWith('.kmz')) {
        const res = await unzipKmz(await file.arrayBuffer())
        kmlText = res.kmlText
        images = res.images
      } else {
        kmlText = await file.text()
      }

      const doc = parseKml(kmlText)
      if (doc.overlay?.href && images.size > 0) {
        const key =
          images.get(doc.overlay.href) ??
          [...images.entries()].find(([k]) => k.endsWith(doc.overlay!.href.split('/').pop() ?? ''))?.[1]
        if (key) {
          const baked = await bakeOverlayImage(key, guessMime(doc.overlay.href), doc.overlay)
          bakedUrl = baked.dataUrl
          bakedDims = baked.dims
        }
      }

      setParsed(doc)
      setPolyIndex(0)
      setOverlayUrl(bakedUrl)
      setOverlayDims(bakedDims)
      applyParsedSelection(doc, 0, bakedUrl, bakedDims)
      onNotice(
        t(
          'Google Earth boundary loaded locally with true North alignment.',
          'गूगल अर्थ सीमा इस डिवाइस पर सही उत्तर दिशा के साथ लोड हो गई।',
        ),
      )
    } catch (err) {
      onError(err instanceof Error ? err.message : t('Could not read KML/KMZ file.', 'KML/KMZ फ़ाइल पढ़ी नहीं जा सकी।'))
    } finally {
      setBusy(false)
    }
  }

  function handleExport() {
    const xml = exportKml(property, checks)
    const blob = new Blob([xml], { type: 'application/vnd.google-earth.kml+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const slug = (property.name || 'jyoti-vastu').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    a.download = `${slug || 'vastu'}-chakra.kml`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    onNotice(t('Vastu Chakra KML overlay downloaded.', 'वास्तु चक्र KML फ़ाइल डाउनलोड हो गई।'))
  }

  function importCheckedPins() {
    const chosen = pins.filter((p) => p.selected)
    if (chosen.length === 0) return
    onAddRooms(chosen.map((p) => ({ use: p.use, name: p.name, at: { x: p.x, y: p.y } })))
    setPins([])
    onNotice(t(`Added ${chosen.length} pin(s) as rooms.`, `${chosen.length} पिन कमरे के रूप में जोड़े गए।`))
  }

  return (
    <>
      <section className="earth-panel noprint" aria-label={t('Google Earth Pro Tools', 'गूगल अर्थ प्रो उपकरण')}>
      <div className="earth-head">
        <div>
          <h4>
            <Compass size={16} />
            {t('Google Earth Pro (.kml / .kmz)', 'गूगल अर्थ प्रो (.kml / .kmz)')}
          </h4>
          <p className="small-note">
            {t(
              'Import a Google Earth plot boundary for true North degree, area, and 16-zone bars, or export a KML Vastu Chakra.',
              'सही उत्तर डिग्री, क्षेत्रफल और 16-ज़ोन विश्लेषण के लिए गूगल अर्थ सीमा लोड करें या KML वास्तु चक्र निर्यात करें।',
            )}
          </p>
        </div>
        <div className="earth-actions">
          <input
            ref={inputRef}
            type="file"
            accept=".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz"
            hidden
            onChange={(e) => void handleFileChange(e)}
          />
          <button
            type="button"
            className="secondary vs-touch"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={16} />
            {busy ? t('Reading…', 'पढ़ा जा रहा है…') : t('Import KML / KMZ', 'KML / KMZ चुनें')}
          </button>
          <button type="button" className="secondary vs-touch" onClick={handleExport}>
            <Download size={16} />
            {t('Export KML Chakra', 'KML चक्र निर्यात')}
          </button>
          {property.plan === 'geo' && (
            <button type="button" className="text-btn vs-touch" onClick={onClearGeo}>
              <RotateCcw size={15} />
              {t('Clear Earth overlay', 'अर्थ नक्शा हटाएँ')}
            </button>
          )}
        </div>
      </div>

      {parsed && parsed.polygons.length > 1 && (
        <label className="earth-select">
          {t('Polygon in file', 'फ़ाइल में भूखंड चुनें')}
          <select
            value={polyIndex}
            onChange={(e) => {
              const next = Number(e.target.value)
              setPolyIndex(next)
              applyParsedSelection(parsed, next, overlayUrl, overlayDims)
            }}
          >
            {parsed.polygons.map((poly, i) => (
              <option key={i} value={i}>
                {poly.name || `Polygon ${i + 1}`}
              </option>
            ))}
          </select>
        </label>
      )}

      {centroidOutside && (
        <p className="earth-warn" role="status">
          <TriangleAlert size={16} />
          {t(
            'Concave plot: calculated mathematical centroid lies outside the built shape. Review the Center (Brahmasthan) pin manually on the map.',
            'कटी या अवतल आकृति: गणितीय केंद्र सीमा से बाहर आया है। कृपया मानचित्र पर ब्रह्मस्थान केंद्र स्वयं जाँचें।',
          )}
        </p>
      )}

      {cornerGuess && (
        <div className="earth-suggest">
          <span>
            {t('Detected plot shape geometry:', 'सीमा आकृति से अनुमानित दोष:')}{' '}
            <strong>
              {Object.entries(cornerGuess.corners)
                .map(([c, v]) => `${c} ${v === 'cut' ? t('Cut', 'कटाव') : t('Extension', 'विस्तार')}`)
                .join(', ')}
              {cornerGuess.westCut ? (Object.keys(cornerGuess.corners).length ? ', ' : '') + t('West Cut', 'पश्चिम कटाव') : ''}
            </strong>
          </span>
          <button
            type="button"
            className="text-btn vs-touch"
            onClick={() => onApplyCorners(cornerGuess.corners, cornerGuess.westCut)}
          >
            {t('Apply corner estimate to Plot & Site', 'भूखंड समीक्षा में लागू करें')}
          </button>
        </div>
      )}

      {pins.length > 0 && (
        <div className="earth-pins">
          <h5>
            <MapPin size={15} />
            {t('Placemark pins from KML', 'KML से प्राप्त स्थान पिन')}
          </h5>
          <div className="earth-pin-list">
            {pins.map((pin, idx) => (
              <div key={idx} className="earth-pin-row">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={pin.selected}
                    onChange={(e) =>
                      setPins((list) =>
                        list.map((p, i) => (i === idx ? { ...p, selected: e.target.checked } : p)),
                      )
                    }
                  />
                  <span>{pin.name}</span>
                </label>
                <select
                  value={pin.use}
                  onChange={(e) =>
                    setPins((list) =>
                      list.map((p, i) => (i === idx ? { ...p, use: e.target.value as Activity } : p)),
                    )
                  }
                >
                  {(Object.keys(activities) as Activity[]).map((useKey) => (
                    <option key={useKey} value={useKey}>
                      {t(...activities[useKey])}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <button type="button" className="secondary vs-touch" onClick={importCheckedPins}>
            {t('Add checked pins as rooms', 'चुने हुए पिन कमरे के रूप में जोड़ें')}
          </button>
        </div>
      )}
      </section>

      {areas.length > 0 && (
        <ZoneBars
          areas={areas}
          areaSqFt={geo?.areaSqFt}
          frontageDeg={geo?.frontageDeg}
          lang={lang}
          printEnabled={printZoneBars}
          onTogglePrint={onTogglePrintZoneBars}
        />
      )}
    </>
  )
}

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
import type { Inspection, Point, Property } from '../core/vastu'
import type { Lang } from '../data/terms'
import { activities, type Activity } from '../data/vastu'
import { ZoneBars } from './ZoneBars'

type Props = {
  property: Property
  checks: Inspection[]
  lang: Lang
  printZoneBars: boolean
  onTogglePrintZoneBars: (enabled: boolean) => void
  onImportGeo: (patch: Partial<Property>, overlayDataUrl?: string, docName?: string) => void
  onApplyCorners: (corners: CornerSuggestion['corners'], westCut: boolean) => void
  onImportPins: (payload: {
    entrance?: { name: string; at: Point }
    rooms: { use: Exclude<Activity, 'entrance'>; name: string; at: Point }[]
  }) => void
  onClearGeo: () => void
  onNotice: (msg: string) => void
}

type PinTarget = Exclude<Activity, 'entrance'> | 'entrance_slot'

type PendingPin = {
  name: string
  x: number
  y: number
  target: PinTarget
  selected: boolean
}

const ENTRANCE_RE = /\b(entrance|entry|gate|door|main)\b|प्रवेश|द्वार/i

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
  overlayFrame?: { x: number; y: number; width: number; height: number },
): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  const blob = new Blob([copy.buffer], { type: mime })
  const needsCanvas =
    typeof document !== 'undefined' &&
    ((ov && Math.abs(ov.rotation) >= 0.05) ||
      (overlayFrame &&
        (Math.abs(overlayFrame.x) > 0.002 ||
          Math.abs(overlayFrame.y) > 0.002 ||
          Math.abs(overlayFrame.width - 1) > 0.002 ||
          Math.abs(overlayFrame.height - 1) > 0.002)))

  if (!needsCanvas) {
    return readAsDataUrl(blob)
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
    const rad = ov ? (-ov.rotation * Math.PI) / 180 : 0
    const rotW = Math.max(1, Math.round(Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad))))
    const rotH = Math.max(1, Math.round(Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad))))

    const frame = overlayFrame ?? { x: 0, y: 0, width: 1, height: 1 }
    const outW = Math.min(1600, Math.max(rotW, Math.round(rotW / Math.max(0.05, frame.width))))
    const outH = Math.min(1600, Math.max(rotH, Math.round(rotH / Math.max(0.05, frame.height))))
    const drawW = frame.width * outW
    const drawH = frame.height * outH
    const cx = frame.x * outW + drawW / 2
    const cy = frame.y * outH + drawH / 2
    const baseScale = Math.min(drawW / Math.max(1, rotW), drawH / Math.max(1, rotH))

    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) return readAsDataUrl(blob)
    ctx.translate(cx, cy)
    ctx.rotate(rad)
    ctx.drawImage(img, -(w * baseScale) / 2, -(h * baseScale) / 2, w * baseScale, h * baseScale)
    return canvas.toDataURL('image/png')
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
  onImportPins,
  onClearGeo,
  onNotice,
}: Props) {
  const { t } = lang
  const inputRef = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<ParsedKml | null>(null)
  const [polyIndex, setPolyIndex] = useState(0)
  const [rawOverlayBytes, setRawOverlayBytes] = useState<{ bytes: Uint8Array; mime: string } | null>(null)
  const [centroidOutside, setCentroidOutside] = useState(false)
  const [pins, setPins] = useState<PendingPin[]>([])
  const [busy, setBusy] = useState(false)
  const [importError, setImportError] = useState('')
  const [showExportForm, setShowExportForm] = useState(false)
  const [exportLat, setExportLat] = useState('')
  const [exportLon, setExportLon] = useState('')
  const [exportRadius, setExportRadius] = useState('35')

  const industrial = Boolean(property.site?.industrial)
  const isGeo = property.plan === 'geo' && !!property.geo
  const geo = isGeo ? property.geo : undefined

  const areas = useMemo(() => {
    if (!geo?.boundary || geo.boundary.length < 3) return []
    return zoneAreas(
      geo.boundary,
      geo.holes ?? [],
      property.center,
      property.aspect || geo.frameWidthFt / Math.max(1e-3, geo.frameHeightFt),
      geo.frameWidthFt,
      geo.frameHeightFt,
    )
  }, [geo, property.center, property.aspect])

  const cornerGuess = useMemo(() => {
    if (!geo?.boundary || geo.boundary.length < 3) return null
    const guess = suggestCornersFromPolygon(geo.boundary, geo.holes ?? [], geo.frameWidthFt, geo.frameHeightFt)
    const westCut = industrial && guess.westCut
    const count = Object.keys(guess.corners).length + (westCut ? 1 : 0)
    return count > 0 ? { corners: guess.corners, westCut } : null
  }, [geo, industrial])

  async function applyParsedSelection(
    doc: ParsedKml,
    idx: number,
    overlayAsset?: { bytes: Uint8Array; mime: string } | null,
  ) {
    const built = buildGeoPlot(doc, { polygonIndex: idx })
    const imgUrl = overlayAsset
      ? await bakeOverlayImage(overlayAsset.bytes, overlayAsset.mime, doc.overlay, built.overlayFrame)
      : undefined
    setCentroidOutside(built.centroidOutside)
    onImportGeo(
      {
        plan: 'geo',
        north: 0,
        center: built.geo.geoOrigin,
        aspect: built.aspect,
        geo: built.geo,
        size: built.autoSize,
      },
      imgUrl,
      doc.name || doc.polygons[idx]?.name,
    )
    const mappedPins: PendingPin[] = doc.points.map((pt) => {
      const frame = projectLatLonToFrame(pt.lat, pt.lon, built.geo)
      const isGatePin = ENTRANCE_RE.test(pt.name)
      const guessed = labelUse(pt.name, industrial)
      const fallback: PinTarget = isGatePin
        ? 'entrance_slot'
        : (guessed ?? (industrial ? 'staff' : 'hall'))
      return {
        name: pt.name,
        x: Math.max(0.02, Math.min(0.98, frame.x)),
        y: Math.max(0.02, Math.min(0.98, frame.y)),
        target: fallback,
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
    setImportError('')
    try {
      let kmlText = ''
      let images = new Map<string, Uint8Array>()

      if (file.name.toLowerCase().endsWith('.kmz')) {
        const res = await unzipKmz(await file.arrayBuffer())
        kmlText = res.kmlText
        images = res.images
      } else {
        kmlText = await file.text()
      }

      const doc = parseKml(kmlText)
      let asset: { bytes: Uint8Array; mime: string } | null = null
      if (doc.overlay?.href && images.size > 0) {
        const key =
          images.get(doc.overlay.href) ??
          [...images.entries()].find(([k]) => k.endsWith(doc.overlay!.href.split('/').pop() ?? ''))?.[1]
        if (key) {
          asset = { bytes: key, mime: guessMime(doc.overlay.href) }
        }
      }

      setParsed(doc)
      setPolyIndex(0)
      setRawOverlayBytes(asset)
      await applyParsedSelection(doc, 0, asset)
      onNotice(
        t(
          'Google Earth boundary loaded locally with true North alignment.',
          'गूगल अर्थ सीमा इस डिवाइस पर सही उत्तर दिशा के साथ लोड हो गई।',
        ),
      )
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('Could not read KML/KMZ file.', 'KML/KMZ फ़ाइल पढ़ी नहीं जा सकी।'))
    } finally {
      setBusy(false)
    }
  }

  function triggerDownload(xml: string) {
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

  function handleExportClick() {
    setImportError('')
    if (isGeo && geo) {
      triggerDownload(exportKml(property, checks, { radiusM: Number(exportRadius) || 35 }))
      return
    }
    setShowExportForm((v) => !v)
  }

  function handleAnchorExport() {
    const lat = Number(exportLat.trim())
    const lon = Number(exportLon.trim())
    const rad = Number(exportRadius.trim() || '35')
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      setImportError(
        t(
          'Enter valid decimal Latitude (-90 to 90) and Longitude (-180 to 180) for the site center before exporting KML.',
          'KML निर्यात से पहले केंद्र के मान्य अक्षांश (-90 से 90) व देशांतर (-180 से 180) भरें।',
        ),
      )
      return
    }
    if (!Number.isFinite(rad) || rad < 10 || rad > 1000) {
      setImportError(t('Enter overlay radius between 10 and 1000 meters.', 'रेडियस 10 से 1000 मीटर के बीच रखें।'))
      return
    }
    setImportError('')
    setShowExportForm(false)
    triggerDownload(exportKml(property, checks, { anchor: { lat, lon }, radiusM: rad }))
  }

  function importCheckedPins() {
    const chosen = pins.filter((p) => p.selected)
    if (chosen.length === 0) return
    const entPin = chosen.find((p) => p.target === 'entrance_slot')
    const roomPins = chosen
      .filter((p): p is PendingPin & { target: Exclude<Activity, 'entrance'> } => p.target !== 'entrance_slot')
      .map((p) => ({ use: p.target, name: p.name, at: { x: p.x, y: p.y } }))
    onImportPins({
      entrance: entPin ? { name: entPin.name, at: { x: entPin.x, y: entPin.y } } : undefined,
      rooms: roomPins,
    })
    setPins([])
    onNotice(t(`Added ${chosen.length} pin(s) to Layout.`, `${chosen.length} पिन नक्शे में जोड़े गए।`))
  }

  const nonEntranceActivities = (Object.keys(activities) as Activity[]).filter(
    (k): k is Exclude<Activity, 'entrance'> => k !== 'entrance',
  )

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
            <button
              type="button"
              className="secondary vs-touch"
              aria-expanded={!isGeo ? showExportForm : undefined}
              onClick={handleExportClick}
            >
              <Download size={16} />
              {t('Export KML Chakra', 'KML चक्र निर्यात')}
            </button>
            {isGeo && (
              <button
                type="button"
                className="text-btn vs-touch"
                onClick={() => {
                  setParsed(null)
                  setPins([])
                  setCentroidOutside(false)
                  setImportError('')
                  onClearGeo()
                }}
              >
                <RotateCcw size={15} />
                {t('Clear Earth overlay', 'अर्थ नक्शा हटाएँ')}
              </button>
            )}
          </div>
        </div>

        {importError && (
          <p className="error" role="alert">
            {importError}
          </p>
        )}

        {showExportForm && !isGeo && (
          <div className="earth-export-box">
            <p className="small-note">
              {t(
                'Anchor this non-Earth property onto real coordinates so Google Earth Pro opens directly at your site:',
                'इस संपत्ति को गूगल अर्थ प्रो में सही स्थान पर खोलने हेतु केंद्र निर्देशांक भरें:',
              )}
            </p>
            <div className="earth-export-fields">
              <label>
                {t('Center Latitude (°)', 'अक्षांश (°)')}
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 26.9124"
                  value={exportLat}
                  onChange={(e) => setExportLat(e.target.value)}
                />
              </label>
              <label>
                {t('Center Longitude (°)', 'देशांतर (°)')}
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 75.7873"
                  value={exportLon}
                  onChange={(e) => setExportLon(e.target.value)}
                />
              </label>
              <label>
                {t('Radius (m)', 'त्रिज्या (मी.)')}
                <input
                  type="number"
                  min={10}
                  max={1000}
                  value={exportRadius}
                  onChange={(e) => setExportRadius(e.target.value)}
                />
              </label>
              <button type="button" className="primary vs-touch" onClick={handleAnchorExport}>
                <Download size={16} />
                {t('Download KML', 'KML डाउनलोड करें')}
              </button>
            </div>
          </div>
        )}

        {parsed && parsed.polygons.length > 1 && (
          <label className="earth-select">
            {t('Polygon in file', 'फ़ाइल में भूखंड चुनें')}
            <select
              value={polyIndex}
              onChange={(e) => {
                const next = Number(e.target.value)
                setPolyIndex(next)
                void applyParsedSelection(parsed, next, rawOverlayBytes)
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
                {cornerGuess.westCut
                  ? (Object.keys(cornerGuess.corners).length ? ', ' : '') + t('West Cut', 'पश्चिम कटाव')
                  : ''}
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
                    value={pin.target}
                    onChange={(e) =>
                      setPins((list) =>
                        list.map((p, i) => (i === idx ? { ...p, target: e.target.value as PinTarget } : p)),
                      )
                    }
                  >
                    <option value="entrance_slot">
                      {t('Main entrance (updates point 1)', 'मुख्य द्वार (बिंदु 1 पर रखें)')}
                    </option>
                    {nonEntranceActivities.map((useKey) => (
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

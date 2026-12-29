import {
  ClipboardPaste,
  Compass,
  Download,
  ExternalLink,
  HelpCircle,
  LocateFixed,
  MapPin,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import type { Place } from '../core/birth'
import {
  buildGeoPlot,
  exportKml,
  googleEarthWebUrl,
  googleMapsUrl,
  parseEarthDocument,
  parseGeoLocation,
  projectLatLonToFrame,
  sampleEarthPlotKml,
  suggestCornersFromPolygon,
  unzipKmz,
  zoneAreas,
  type CornerSuggestion,
  type KmlOverlay,
  type ParsedKml,
} from '../core/kml'
import { findPlaces, loadPlaces } from '../core/places'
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

function validLatLonPair(latStr: string, lonStr: string): { lat: number; lon: number } | null {
  if (!latStr.trim() || !lonStr.trim()) return null
  const lat = Number(latStr.trim())
  const lon = Number(lonStr.trim())
  if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return null
  }
  return { lat, lon }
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
  const [dragging, setDragging] = useState(false)
  const [importError, setImportError] = useState('')
  const [showPasteBox, setShowPasteBox] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [showExportForm, setShowExportForm] = useState(false)
  const [locateQuery, setLocateQuery] = useState('')
  const [placeHits, setPlaceHits] = useState<Place[]>([])
  const [gpsBusy, setGpsBusy] = useState(false)
  const [exportLat, setExportLat] = useState('')
  const [exportLon, setExportLon] = useState('')
  const [exportRadius, setExportRadius] = useState('35')

  const industrial = Boolean(property.site?.industrial)
  const isGeo = property.plan === 'geo' && !!property.geo
  const geo = isGeo ? property.geo : undefined

  useEffect(() => {
    const q = locateQuery.trim()
    if (!showExportForm || isGeo || q.length < 2) {
      setPlaceHits([])
      return
    }
    const direct = parseGeoLocation(q)
    if (direct) {
      setExportLat(direct.lat.toFixed(6))
      setExportLon(direct.lon.toFixed(6))
      setPlaceHits([])
      setImportError('')
      return
    }
    let ignore = false
    const timer = setTimeout(() => {
      loadPlaces()
        .then((entries) => {
          if (!ignore) setPlaceHits(findPlaces(entries, q).slice(0, 6))
        })
        .catch(() => {
          if (!ignore) setPlaceHits([])
        })
    }, 120)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [locateQuery, showExportForm, isGeo])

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

  async function loadParsedDocument(
    doc: ParsedKml,
    asset: { bytes: Uint8Array; mime: string } | null,
    noticeMsg: string,
  ) {
    setParsed(doc)
    setPolyIndex(0)
    setRawOverlayBytes(asset)
    await applyParsedSelection(doc, 0, asset)
    setShowExportForm(false)
    setShowPasteBox(false)
    onNotice(noticeMsg)
  }

  async function loadEarthFile(file: File) {
    setBusy(true)
    setImportError('')
    try {
      let text = ''
      let images = new Map<string, Uint8Array>()

      if (file.name.toLowerCase().endsWith('.kmz')) {
        const res = await unzipKmz(await file.arrayBuffer())
        text = res.kmlText
        images = res.images
      } else {
        text = await file.text()
      }

      const doc = parseEarthDocument(text)
      let asset: { bytes: Uint8Array; mime: string } | null = null
      if (doc.overlay?.href && images.size > 0) {
        const key =
          images.get(doc.overlay.href) ??
          [...images.entries()].find(([k]) => k.endsWith(doc.overlay!.href.split('/').pop() ?? ''))?.[1]
        if (key) {
          asset = { bytes: key, mime: guessMime(doc.overlay.href) }
        }
      }

      await loadParsedDocument(
        doc,
        asset,
        t(
          'Google Earth boundary loaded locally with true North alignment.',
          'गूगल अर्थ सीमा इस डिवाइस पर सही उत्तर दिशा के साथ लोड हो गई।',
        ),
      )
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : t('Could not read KML, KMZ, or GeoJSON file.', 'KML, KMZ या GeoJSON फ़ाइल पढ़ी नहीं जा सकी।'),
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await loadEarthFile(file)
  }

  async function handleDrop(e: DragEvent<HTMLElement>) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    await loadEarthFile(file)
  }

  async function handleSampleLoad() {
    setBusy(true)
    setImportError('')
    try {
      const doc = parseEarthDocument(sampleEarthPlotKml())
      await loadParsedDocument(
        doc,
        null,
        t(
          'Sample plot loaded. Check the 16-zone bars, corner pins, or export its KML Chakra.',
          'नमूना भूखंड लोड हो गया। अब 16-ज़ोन ग्राफ़, पिन या KML चक्र निर्यात देख सकते हैं।',
        ),
      )
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('Could not load sample plot.', 'नमूना भूखंड लोड नहीं हो सका।'))
    } finally {
      setBusy(false)
    }
  }

  async function handlePasteSubmit() {
    const trimmed = pasteText.trim()
    if (!trimmed) {
      setImportError(t('Paste KML XML, GeoJSON, or a Google Maps/Earth link first.', 'पहले KML, GeoJSON या गूगल मैप्स/अर्थ लिंक पेस्ट करें।'))
      return
    }
    setImportError('')

    const coords = parseGeoLocation(trimmed)
    if (coords && !trimmed.startsWith('<') && !trimmed.startsWith('{')) {
      setExportLat(coords.lat.toFixed(6))
      setExportLon(coords.lon.toFixed(6))
      setLocateQuery(trimmed)
      setShowPasteBox(false)
      if (!isGeo) setShowExportForm(true)
      onNotice(
        t(
          `Site coordinates set (${coords.lat.toFixed(4)}°, ${coords.lon.toFixed(4)}°). Download KML or open Google Earth Web.`,
          `स्थान के निर्देशांक भर गए (${coords.lat.toFixed(4)}°, ${coords.lon.toFixed(4)}°)। अब KML डाउनलोड करें या गूगल अर्थ खोलें।`,
        ),
      )
      return
    }

    setBusy(true)
    try {
      const doc = parseEarthDocument(trimmed)
      await loadParsedDocument(
        doc,
        null,
        t(
          'Pasted plot loaded locally with true North alignment.',
          'पेस्ट किया गया भूखंड सही उत्तर दिशा के साथ लोड हो गया।',
        ),
      )
      setPasteText('')
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : t('Could not read pasted KML, GeoJSON, or coordinates.', 'पेस्ट किया गया KML, GeoJSON या निर्देशांक पढ़ा नहीं जा सका।'),
      )
    } finally {
      setBusy(false)
    }
  }

  function handleUseGps() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setImportError(t('GPS location is unavailable in this browser.', 'इस ब्राउज़र में GPS स्थान उपलब्ध नहीं है।'))
      return
    }
    setGpsBusy(true)
    setImportError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setExportLat(pos.coords.latitude.toFixed(6))
        setExportLon(pos.coords.longitude.toFixed(6))
        setPlaceHits([])
        setGpsBusy(false)
        onNotice(t('Current GPS coordinates filled.', 'वर्तमान GPS निर्देशांक भर दिए गए।'))
      },
      () => {
        setGpsBusy(false)
        setImportError(
          t(
            'Could not access location permission. Paste a Google Maps link or search a city instead.',
            'स्थान की अनुमति नहीं मिली। कृपया गूगल मैप्स लिंक पेस्ट करें या शहर चुनें।',
          ),
        )
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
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
    const anchor = validLatLonPair(exportLat, exportLon)
    const rad = Number(exportRadius.trim() || '35')
    if (!anchor) {
      setImportError(
        t(
          'Search a city, paste a Google Maps/Earth link, or enter valid Latitude and Longitude first.',
          'पहले शहर खोजें, गूगल मैप्स/अर्थ लिंक पेस्ट करें, या मान्य अक्षांश-देशांतर भरें।',
        ),
      )
      return
    }
    if (!Number.isFinite(rad) || rad < 10 || rad > 1000) {
      setImportError(t('Enter overlay radius between 10 and 1000 meters.', 'रेडियस 10 से 1000 मीटर के बीच रखें।'))
      return
    }
    setImportError('')
    triggerDownload(exportKml(property, checks, { anchor, radiusM: rad }))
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
  const anchorPair = validLatLonPair(exportLat, exportLon)
  const activeCoords = geo ? { lat: geo.lat, lon: geo.lon } : anchorPair
  const radiusNum = Math.min(1000, Math.max(10, Number(exportRadius) || 35))

  return (
    <>
      <section
        className={dragging ? 'earth-panel earth-dragging noprint' : 'earth-panel noprint'}
        aria-label={t('Google Earth Pro Tools', 'गूगल अर्थ प्रो उपकरण')}
        onDragEnter={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!dragging) setDragging(true)
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragging(false)
          }
        }}
        onDrop={(e) => void handleDrop(e)}
      >
        <div className="earth-head">
          <div>
            <h4>
              <Compass size={16} />
              {t('Google Earth Pro (.kml / .kmz / .geojson)', 'गूगल अर्थ प्रो (.kml / .kmz / .geojson)')}
            </h4>
            <p className="small-note">
              {t(
                'Drop or choose a Google Earth file for automatic true North (0°), dimensions & 16-zone bars, or export your Vastu Chakra back to Earth.',
                'सही उत्तर (0°), नाप और 16-ज़ोन विश्लेषण के लिए गूगल अर्थ फ़ाइल यहाँ छोड़ें या चुनें, अथवा अपना वास्तु चक्र KML निर्यात करें।',
              )}
            </p>
          </div>
          <div className="earth-actions">
            <input
              ref={inputRef}
              type="file"
              accept=".kml,.kmz,.geojson,.json,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/geo+json"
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
              aria-expanded={showPasteBox}
              onClick={() => {
                setImportError('')
                setShowPasteBox((v) => !v)
              }}
            >
              <ClipboardPaste size={16} />
              {t('Paste KML / Link', 'KML / लिंक पेस्ट करें')}
            </button>
            {!isGeo && (
              <button
                type="button"
                className="secondary vs-touch"
                disabled={busy}
                onClick={() => void handleSampleLoad()}
              >
                <Sparkles size={16} />
                {t('Try sample plot', 'नमूना भूखंड देखें')}
              </button>
            )}
            <button
              type="button"
              className="secondary vs-touch"
              aria-expanded={!isGeo ? showExportForm : undefined}
              onClick={handleExportClick}
            >
              <Download size={16} />
              {t('Export KML Chakra', 'KML चक्र निर्यात')}
            </button>
            <a
              className="secondary vs-touch earth-link-btn"
              href={activeCoords ? googleEarthWebUrl(activeCoords.lat, activeCoords.lon, radiusNum) : 'https://earth.google.com/web/'}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={16} />
              {activeCoords ? t('Open in Earth Web', 'अर्थ वेब में खोलें') : t('Google Earth Web', 'गूगल अर्थ वेब')}
            </a>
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

        {dragging && (
          <p className="earth-drop-banner" role="status">
            {t('Drop .kml, .kmz, or .geojson file here to load', 'लोड करने के लिए .kml, .kmz या .geojson फ़ाइल यहाँ छोड़ें')}
          </p>
        )}

        {importError && (
          <p className="error" role="alert">
            {importError}
          </p>
        )}

        {isGeo && geo && (
          <div className="earth-summary" aria-label={t('Imported plot summary', 'आयातित भूखंड सारांश')}>
            <span className="earth-chip earth-chip-north">
              {t('True North 0° locked', 'सही उत्तर 0° लॉक')}
            </span>
            {geo.areaSqFt !== undefined && (
              <span className="earth-chip">
                {t('Area', 'क्षेत्रफल')}: <strong>{Math.round(geo.areaSqFt).toLocaleString()} ft²</strong>
              </span>
            )}
            {geo.obbWidthFt !== undefined && geo.obbHeightFt !== undefined && (
              <span className="earth-chip">
                {t('Approx size', 'अनुमानित नाप')}:{' '}
                <strong>
                  {Math.round(geo.obbWidthFt)} × {Math.round(geo.obbHeightFt)} ft
                </strong>
              </span>
            )}
            {geo.perimeterFt !== undefined && (
              <span className="earth-chip">
                {t('Perimeter', 'परिधि')}: <strong>{Math.round(geo.perimeterFt)} ft</strong>
              </span>
            )}
            {geo.frontageDeg !== undefined && (
              <span className="earth-chip">
                {t('Frontage', 'सड़क मुख')}: <strong>{Math.round(geo.frontageDeg)}°</strong>
              </span>
            )}
            <a
              className="earth-chip earth-chip-link"
              href={googleMapsUrl(geo.lat, geo.lon)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {geo.lat.toFixed(5)}, {geo.lon.toFixed(5)} ↗
            </a>
          </div>
        )}

        {showPasteBox && (
          <div className="earth-export-box">
            <p className="small-note">
              {t(
                'In Google Earth Pro, right-click any polygon or folder and choose Copy, then paste here — or paste GeoJSON / a Google Maps link:',
                'गूगल अर्थ प्रो में किसी भूखंड पर राइट-क्लिक करके Copy चुनें और यहाँ पेस्ट करें — या GeoJSON / गूगल मैप्स लिंक डालें:',
              )}
            </p>
            <textarea
              className="earth-paste-area"
              rows={3}
              placeholder={t(
                'Paste <kml>…</kml>, <Placemark>…</Placemark>, GeoJSON, or https://maps.google.com/…',
                '<kml>…</kml>, <Placemark>…</Placemark>, GeoJSON या गूगल मैप्स लिंक पेस्ट करें',
              )}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
            />
            <div className="earth-actions">
              <button
                type="button"
                className="primary vs-touch"
                disabled={busy}
                onClick={() => void handlePasteSubmit()}
              >
                <ClipboardPaste size={16} />
                {t('Load pasted data', 'पेस्ट डेटा लोड करें')}
              </button>
              <button type="button" className="text-btn vs-touch" onClick={() => setShowPasteBox(false)}>
                {t('Close', 'बंद करें')}
              </button>
            </div>
          </div>
        )}

        {showExportForm && !isGeo && (
          <div className="earth-export-box">
            <p className="small-note">
              {t(
                'Search your city, tap Use GPS, or paste a Google Maps/Earth link to anchor your Chakra KML at the real site:',
                'अपने भूखंड पर वास्तु चक्र खोलने के लिए शहर चुनें, GPS दबाएँ या गूगल मैप्स/अर्थ लिंक पेस्ट करें:',
              )}
            </p>
            <div className="earth-locate-row">
              <input
                type="text"
                className="earth-locate-input"
                placeholder={t(
                  'Type city name, paste Google Maps link, or "26.9124, 75.7873"',
                  'शहर लिखें, गूगल मैप्स लिंक पेस्ट करें, या "26.9124, 75.7873"',
                )}
                value={locateQuery}
                onChange={(e) => setLocateQuery(e.target.value)}
              />
              <button
                type="button"
                className="secondary vs-touch"
                disabled={gpsBusy}
                onClick={handleUseGps}
              >
                <LocateFixed size={16} />
                {gpsBusy ? t('Locating…', 'खोज रहे हैं…') : t('Use my GPS', 'मेरा GPS भरें')}
              </button>
            </div>
            {placeHits.length > 0 && (
              <div className="earth-place-hits" role="listbox" aria-label={t('Matching cities', 'मिलते-जुलते शहर')}>
                {placeHits.map((pl) => (
                  <button
                    key={pl.name + pl.latitude}
                    type="button"
                    className="earth-place-btn"
                    onClick={() => {
                      setExportLat(pl.latitude.toFixed(6))
                      setExportLon(pl.longitude.toFixed(6))
                      setLocateQuery(pl.name)
                      setPlaceHits([])
                      setImportError('')
                    }}
                  >
                    {pl.name} ({pl.latitude.toFixed(2)}°, {pl.longitude.toFixed(2)}°)
                  </button>
                ))}
              </div>
            )}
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
              {anchorPair && (
                <a
                  className="secondary vs-touch earth-link-btn"
                  href={googleMapsUrl(anchorPair.lat, anchorPair.lon)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={16} />
                  {t('Maps', 'मैप्स')}
                </a>
              )}
            </div>
          </div>
        )}

        <details className="earth-guide">
          <summary>
            <HelpCircle size={15} />
            {t('How to measure a plot in Google Earth Pro (3 quick steps)', 'गूगल अर्थ प्रो से भूखंड नापने के 3 आसान चरण')}
          </summary>
          <ol>
            <li>
              {t(
                'Open Google Earth Pro, find the plot, press R for true North, and outline corners with Add Polygon. Optionally add a Path along the road and pins named Main Gate or Kitchen.',
                'गूगल अर्थ प्रो खोलें, R दबाकर उत्तर सीधा करें और Add Polygon से कोने जोड़ें। चाहें तो सड़क के लिए Path और Main Gate या Kitchen नाम के पिन लगाएँ।',
              )}
            </li>
            <li>
              {t(
                'Right-click the folder/polygon → Save Place As (.kmz or .kml) and drop it here — or choose Copy and click Paste KML / Link above.',
                'फ़ोल्डर पर राइट-क्लिक → Save Place As (.kmz या .kml) करके यहाँ छोड़ें — या Copy चुनकर ऊपर Paste KML / Link दबाएँ।',
              )}
            </li>
            <li>
              {t(
                'Click Export KML Chakra anytime and double-click the downloaded file to see all 16 Vastu zones, 32 gates, North arrow, and rooms over satellite imagery.',
                'सैटेलाइट नक्शे पर 16 ज़ोन, 32 द्वार और कमरे देखने के लिए Export KML Chakra दबाएँ और डाउनलोड फ़ाइल गूगल अर्थ प्रो में खोलें।',
              )}
            </li>
          </ol>
        </details>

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

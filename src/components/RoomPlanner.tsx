import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { AlertTriangle, AppWindow, Archive, Armchair, BedDouble, DoorOpen, Layers2, Move, Plus, RotateCcw, RotateCw, Ruler, Send, Sofa, Table2, Trash2, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCatalog } from '../catalog'
import { whatsappLink } from '../data'
import { WhatsAppIcon } from './BrandIcons'

type ItemKind = 'sofa' | 'sectional' | 'chair' | 'table' | 'bed' | 'wardrobe' | 'rug' | 'door' | 'window'
type RoomKind = 'living' | 'bedroom' | 'dining'
type OpeningWall = 'top' | 'right' | 'bottom' | 'left'
type PlannerItem = {
  id: string
  kind: ItemKind
  width: number
  depth: number
  x: number
  y: number
  rotation: number
  color: string
  wall?: OpeningWall
  flip?: boolean
}
type LibraryItem = Pick<PlannerItem, 'kind' | 'width' | 'depth' | 'color'> & { nameAr: string; nameHe: string }
type SharedPlan = { v: 1; roomKind: RoomKind; roomWidth: number; roomDepth: number; items: PlannerItem[] }

const library: LibraryItem[] = [
  { kind: 'sofa', nameAr: 'أريكة', nameHe: 'ספה', width: 240, depth: 95, color: '#cfc3b0' },
  { kind: 'sectional', nameAr: 'كنب زاوية', nameHe: 'ספה פינתית', width: 280, depth: 210, color: '#cfc3b0' },
  { kind: 'chair', nameAr: 'كرسي', nameHe: 'כיסא', width: 80, depth: 80, color: '#a89f90' },
  { kind: 'table', nameAr: 'طاولة وسط', nameHe: 'שולחן סלון', width: 120, depth: 70, color: '#f0efed' },
  { kind: 'bed', nameAr: 'سرير', nameHe: 'מיטה', width: 180, depth: 210, color: '#f0efed' },
  { kind: 'wardrobe', nameAr: 'خزانة', nameHe: 'ארון', width: 240, depth: 60, color: '#a89f90' },
  { kind: 'rug', nameAr: 'سجادة', nameHe: 'שטיח', width: 280, depth: 200, color: '#e5e5e5' },
  { kind: 'door', nameAr: 'باب', nameHe: 'דלת', width: 90, depth: 0, color: '#f0efed' },
  { kind: 'window', nameAr: 'شباك', nameHe: 'חלון', width: 120, depth: 0, color: '#f0efed' },
]

const initialItems: PlannerItem[] = [
  { id: 'initial-rug', kind: 'rug', width: 280, depth: 200, x: 240, y: 245, rotation: 0, color: '#e5e5e5' },
  { id: 'initial-sofa', kind: 'sofa', width: 240, depth: 95, x: 240, y: 78, rotation: 0, color: '#cfc3b0' },
  { id: 'initial-table', kind: 'table', width: 120, depth: 70, x: 240, y: 235, rotation: 0, color: '#f0efed' },
]

const roomKinds: RoomKind[] = ['living', 'bedroom', 'dining']
const kindCodes: Record<ItemKind, string> = { sofa: 's', sectional: 'l', chair: 'c', table: 't', bed: 'b', wardrobe: 'w', rug: 'r', door: 'd', window: 'n' }
const kindFromCode = Object.fromEntries(Object.entries(kindCodes).map(([kind, code]) => [code, kind])) as Record<string, ItemKind>
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const isOpening = (kind: ItemKind) => kind === 'door' || kind === 'window'
const openingAngles: Record<OpeningWall, number> = { top: 0, right: 90, bottom: 180, left: 270 }
const openingFromAngle: Record<number, OpeningWall> = { 0: 'top', 90: 'right', 180: 'bottom', 270: 'left' }
const nextOpeningWall: Record<OpeningWall, OpeningWall> = { top: 'right', right: 'bottom', bottom: 'left', left: 'top' }
const openingWallLength = (wall: OpeningWall, widthCm: number, depthCm: number) => wall === 'top' || wall === 'bottom' ? widthCm : depthCm
const maxItemWidth = (item: PlannerItem, widthCm: number, depthCm: number) => isOpening(item.kind)
  ? openingWallLength(item.wall ?? openingFromAngle[item.rotation] ?? 'top', widthCm, depthCm)
  : item.rotation % 180 === 0 ? widthCm : depthCm
const maxItemDepth = (item: PlannerItem, widthCm: number, depthCm: number) => item.rotation % 180 === 0 ? depthCm : widthCm
const constrainPlannerItem = (item: PlannerItem, widthCm: number, depthCm: number): PlannerItem => {
  if (isOpening(item.kind)) {
    const wall = item.wall ?? openingFromAngle[item.rotation] ?? 'top'
    const rotation = openingAngles[wall]
    const wallLength = openingWallLength(wall, widthCm, depthCm)
    const width = Math.round(clamp(Number.isFinite(item.width) ? item.width : 90, 20, wallLength))
    const along = clamp(wall === 'top' || wall === 'bottom' ? item.x : item.y, width / 2, wallLength - width / 2)
    return {
      ...item,
      width,
      depth: 0,
      wall,
      rotation,
      flip: item.kind === 'door' ? Boolean(item.flip) : false,
      x: wall === 'left' ? 0 : wall === 'right' ? widthCm : along,
      y: wall === 'top' ? 0 : wall === 'bottom' ? depthCm : along,
    }
  }
  const rotation = [0, 90, 180, 270].includes(item.rotation) ? item.rotation : 0
  const next = { ...item, rotation }
  const width = Math.round(clamp(Number.isFinite(item.width) ? item.width : 20, 20, maxItemWidth(next, widthCm, depthCm)))
  const depth = Math.round(clamp(Number.isFinite(item.depth) ? item.depth : 20, 20, maxItemDepth(next, widthCm, depthCm)))
  const sized = { ...next, width, depth }
  const size = footprint(sized)
  const x = size.width >= widthCm ? widthCm / 2 : clamp(item.x, size.width / 2, widthCm - size.width / 2)
  const y = size.depth >= depthCm ? depthCm / 2 : clamp(item.y, size.depth / 2, depthCm - size.depth / 2)
  return { ...sized, x, y }
}
const itemIcons: Record<ItemKind, LucideIcon> = { sofa: Sofa, sectional: Sofa, chair: Armchair, table: Table2, bed: BedDouble, wardrobe: Archive, rug: Layers2, door: DoorOpen, window: AppWindow }
const furnitureLibrary = library.filter((entry) => !isOpening(entry.kind))
const openingLibrary = library.filter((entry) => isOpening(entry.kind))
const footprint = (item: PlannerItem) => item.rotation % 180 === 0
  ? { width: item.width, depth: item.depth }
  : { width: item.depth, depth: item.width }

function encodePlan(plan: SharedPlan) {
  const header = ['1', roomKinds.indexOf(plan.roomKind).toString(36), Math.round(plan.roomWidth * 100).toString(36), Math.round(plan.roomDepth * 100).toString(36)]
  const items = plan.items.map((item) => [
    kindCodes[item.kind], Math.round(item.width).toString(36), (isOpening(item.kind) ? item.kind === 'door' && item.flip ? 1 : 0 : Math.round(item.depth)).toString(36),
    Math.round(item.x).toString(36), Math.round(item.y).toString(36), (item.rotation / 90).toString(36),
  ].join('~'))
  return [...header, ...items].join('~')
}

function normalizeItems(entries: PlannerItem[], widthCm: number, depthCm: number) {
  return entries.slice(0, 40).flatMap((entry, index) => {
    if (!entry || typeof entry !== 'object') return []
    const definition = library.find((candidate) => candidate.kind === entry.kind)
    if (!definition) return []
    const rotation = [0, 90, 180, 270].includes(entry.rotation) ? entry.rotation : 0
    const opening = isOpening(definition.kind)
    const item: PlannerItem = {
      id: `shared-${index}-${definition.kind}`,
      kind: definition.kind,
      width: clamp(Number(entry.width) || definition.width, 20, 1000),
      depth: opening ? 0 : clamp(Number(entry.depth) || definition.depth, 20, 1000),
      x: Number.isFinite(entry.x) ? entry.x : widthCm / 2,
      y: Number.isFinite(entry.y) ? entry.y : depthCm / 2,
      rotation,
      color: definition.color,
      wall: opening ? openingFromAngle[rotation] ?? 'top' : undefined,
      flip: definition.kind === 'door' ? Boolean(entry.flip ?? Number(entry.depth) === 1) : false,
    }
    return [constrainPlannerItem(item, widthCm, depthCm)]
  })
}

function readCompactPlan(encoded: string): SharedPlan | null {
  const parts = encoded.split('~')
  if (parts[0] !== '1' || parts.length < 4) return null
  const roomKind = roomKinds[Number.parseInt(parts[1], 36)] ?? 'living'
  const widthCm = clamp(Number.parseInt(parts[2], 36) || 480, 200, 1200)
  const depthCm = clamp(Number.parseInt(parts[3], 36) || 420, 200, 1200)
  const entries: PlannerItem[] = []
  for (let index = 4; index + 5 < parts.length && entries.length < 40; index += 6) {
    const kind = kindFromCode[parts[index]]
    if (!kind) continue
    const definition = library.find((candidate) => candidate.kind === kind)!
    entries.push({
      id: `compact-${index}`, kind,
      width: Number.parseInt(parts[index + 1], 36) || definition.width,
      depth: Number.parseInt(parts[index + 2], 36) || definition.depth,
      x: Number.parseInt(parts[index + 3], 36) || widthCm / 2,
      y: Number.parseInt(parts[index + 4], 36) || depthCm / 2,
      rotation: clamp(Number.parseInt(parts[index + 5], 36) || 0, 0, 3) * 90,
      color: definition.color,
    })
  }
  return { v: 1, roomKind, roomWidth: widthCm / 100, roomDepth: depthCm / 100, items: normalizeItems(entries, widthCm, depthCm) }
}

function readLegacyPlan(encoded: string): SharedPlan | null {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(encoded.length / 4) * 4, '=')
  const bytes = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
  const value = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SharedPlan>
  if (value.v !== 1 || !Array.isArray(value.items)) return null
  const roomKind: RoomKind = value.roomKind === 'bedroom' || value.roomKind === 'dining' ? value.roomKind : 'living'
  const roomWidth = clamp(Number(value.roomWidth) || 4.8, 2, 12)
  const roomDepth = clamp(Number(value.roomDepth) || 4.2, 2, 12)
  const widthCm = Math.round(roomWidth * 100)
  const depthCm = Math.round(roomDepth * 100)
  return { v: 1, roomKind, roomWidth, roomDepth, items: normalizeItems(value.items, widthCm, depthCm) }
}

function readSharedPlan(): SharedPlan | null {
  const params = new URLSearchParams(window.location.search)
  const compact = params.get('p')
  if (compact && compact.length <= 6000) {
    try { return readCompactPlan(compact) } catch { return null }
  }
  const legacy = params.get('plan')
  if (legacy && legacy.length <= 30000) {
    try { return readLegacyPlan(legacy) } catch { return null }
  }
  return null
}

function DimensionInput({ value, onValueChange, max = 1000 }: { value: number; onValueChange: (value: number) => void; max?: number }) {
  const [draft, setDraft] = useState(String(value))
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!editing) setDraft(String(value))
  }, [value, editing])

  const commit = () => {
    setEditing(false)
    const parsed = Number(draft)
    if (!draft.trim() || !Number.isFinite(parsed)) {
      setDraft(String(value))
      return
    }
    const next = Math.round(clamp(parsed, 20, max))
    setDraft(String(next))
    onValueChange(next)
  }

  return <input
    type="number"
    min="20"
    max={max}
    step="5"
    inputMode="numeric"
    dir="ltr"
    value={draft}
    onFocus={() => setEditing(true)}
    onChange={(event) => {
      const nextDraft = event.target.value
      setDraft(nextDraft)
      const parsed = Number(nextDraft)
      if (nextDraft.trim() && Number.isFinite(parsed) && parsed >= 20 && parsed <= max) onValueChange(Math.round(parsed))
    }}
    onBlur={commit}
    onKeyDown={(event) => {
      if (event.key === 'Enter') {
        event.preventDefault()
        event.currentTarget.blur()
      }
    }}
  />
}

function ItemShape({ item, scale }: { item: PlannerItem; scale: number }) {
  const width = item.width * scale
  const depth = item.depth * scale
  const x = -width / 2
  const y = -depth / 2
  if (item.kind === 'rug') return <>
    <rect className="planner-shape planner-rug" x={x} y={y} width={width} height={depth} rx={2} />
    <rect className="planner-detail-line" x={x + 7} y={y + 7} width={Math.max(0, width - 14)} height={Math.max(0, depth - 14)} rx={1} />
  </>
  if (item.kind === 'sectional') return <>
    <path className="planner-shape" d={`M ${x} ${y} H ${x + width} V ${y + depth} H ${x + width * .42} V ${y + depth * .48} H ${x} Z`} />
    <path className="planner-detail-line" d={`M ${x + 9} ${y + depth * .18} H ${x + width - 9} M ${x + width / 3} ${y + depth * .18} V ${y + depth * .43} M ${x + width * 2 / 3} ${y + depth * .18} V ${y + depth - 8} M ${x + width * .18} ${y + depth * .52} V ${y + depth - 8}`} />
  </>
  if (item.kind === 'sofa') return <>
    <rect className="planner-shape" x={x} y={y} width={width} height={depth} rx={6} />
    <path className="planner-detail-line" d={`M ${x + 9} ${y + depth * .32} H ${x + width - 9} M ${x + width / 3} ${y + depth * .32} V ${y + depth - 8} M ${x + width * 2 / 3} ${y + depth * .32} V ${y + depth - 8}`} />
  </>
  if (item.kind === 'bed') return <>
    <rect className="planner-shape" x={x} y={y} width={width} height={depth} rx={4} />
    <rect className="planner-detail-line" x={x + 10} y={y + 10} width={Math.max(0, width / 2 - 15)} height={Math.min(32, depth * .18)} rx={5} />
    <rect className="planner-detail-line" x={x + width / 2 + 5} y={y + 10} width={Math.max(0, width / 2 - 15)} height={Math.min(32, depth * .18)} rx={5} />
    <path className="planner-detail-line" d={`M ${x + 6} ${y + depth * .38} H ${x + width - 6}`} />
  </>
  if (item.kind === 'wardrobe') return <>
    <rect className="planner-shape" x={x} y={y} width={width} height={depth} rx={1} />
    <path className="planner-detail-line" d={`M ${x + width / 3} ${y} V ${y + depth} M ${x + width * 2 / 3} ${y} V ${y + depth}`} />
  </>
  if (item.kind === 'door') {
    const half = width / 2
    const hingeX = item.flip ? half : -half
    const freeX = -hingeX
    return <>
      <rect className="planner-opening-hit" x={-half} y={-13} width={width} height={26} />
      <line className="planner-wall-gap" x1={-half} y1={0} x2={half} y2={0} />
      <path className="planner-opening-symbol planner-door-frame" d={`M ${-half} -7 V 7 M ${half} -7 V 7`} />
      <path className="planner-opening-symbol planner-door-leaf" d={`M ${hingeX} 0 V ${width} M ${freeX} 0 A ${width} ${width} 0 0 ${item.flip ? 0 : 1} ${hingeX} ${width}`} />
      <circle className="planner-door-hinge" cx={hingeX} cy={0} r={2.2} />
    </>
  }
  if (item.kind === 'window') return <>
    <rect className="planner-opening-hit" x={x} y={-13} width={width} height={26} />
    <line className="planner-wall-gap" x1={x} y1={0} x2={x + width} y2={0} />
    <path className="planner-opening-symbol" d={`M ${x} -5 H ${x + width} M ${x} 5 H ${x + width} M ${x} -5 V 5 M ${x + width} -5 V 5`} />
  </>
  if (item.kind === 'table') return <>
    <rect className="planner-shape" x={x} y={y} width={width} height={depth} rx={Math.min(width, depth) / 2} />
    <rect className="planner-detail-line" x={x + 8} y={y + 8} width={Math.max(0, width - 16)} height={Math.max(0, depth - 16)} rx={Math.min(width, depth) / 2} />
  </>
  return <>
    <rect className="planner-shape" x={x} y={y} width={width} height={depth} rx={9} />
    <rect className="planner-detail-line" x={x + 9} y={y + 9} width={Math.max(0, width - 18)} height={Math.max(0, depth - 18)} rx={7} />
  </>
}

export default function RoomPlanner() {
  const { t, i18n } = useTranslation()
  const { settings } = useCatalog()
  const isHebrew = i18n.resolvedLanguage === 'he'
  const [sharedPlan] = useState(readSharedPlan)
  const [roomKind, setRoomKind] = useState<RoomKind>(sharedPlan?.roomKind ?? 'living')
  const [roomWidth, setRoomWidth] = useState(sharedPlan?.roomWidth ?? 4.8)
  const [roomDepth, setRoomDepth] = useState(sharedPlan?.roomDepth ?? 4.2)
  const [items, setItems] = useState<PlannerItem[]>(sharedPlan?.items ?? initialItems)
  const [selectedId, setSelectedId] = useState<string | null>(sharedPlan?.items.find((item) => item.kind !== 'rug' && !isOpening(item.kind))?.id ?? sharedPlan?.items[0]?.id ?? 'initial-sofa')
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [mobileCanvas, setMobileCanvas] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  const idCounter = useRef(0)
  const svgRef = useRef<SVGSVGElement>(null)
  const dragRef = useRef<{ id: string; pointerId: number; offsetX: number; offsetY: number } | null>(null)
  const resizeRef = useRef<{ id: string; pointerId: number; startX: number; startY: number; width: number; depth: number } | null>(null)
  const widthCm = Math.round(roomWidth * 100)
  const depthCm = Math.round(roomDepth * 100)
  const selected = items.find((item) => item.id === selectedId) || null
  const furnitureItems = items.filter((item) => !isOpening(item.kind))
  const roomKindKey = roomKind === 'living' ? 'غرفة معيشة' : roomKind === 'bedroom' ? 'غرفة نوم' : 'غرفة طعام'

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const update = () => setMobileCanvas(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const layout = useMemo(() => {
    const scale = Math.min(630 / widthCm, 390 / depthCm)
    return { scale, x: (780 - widthCm * scale) / 2, y: 74 + (390 - depthCm * scale) / 2 }
  }, [widthCm, depthCm])
  const roomSvgWidth = widthCm * layout.scale
  const mobileViewWidth = Math.max(420, roomSvgWidth + 52)
  const viewBox = mobileCanvas ? `${layout.x + roomSvgWidth / 2 - mobileViewWidth / 2} 20 ${mobileViewWidth} 520` : '0 0 780 560'
  const drawnItems = useMemo(() => [...items].sort((a, b) => Number(a.kind !== 'rug') - Number(b.kind !== 'rug')), [items])
  const invalidItems = items.filter((item) => {
    if (isOpening(item.kind)) return false
    const size = footprint(item)
    return size.width > widthCm || size.depth > depthCm
  })

  const itemName = (kind: ItemKind) => {
    const entry = library.find((item) => item.kind === kind)
    return isHebrew ? entry?.nameHe || kind : entry?.nameAr || kind
  }
  const constrainItem = (item: PlannerItem): PlannerItem => constrainPlannerItem(item, widthCm, depthCm)

  useEffect(() => {
    setItems((current) => current.map((item) => constrainPlannerItem(item, widthCm, depthCm)))
  }, [widthCm, depthCm])

  const addItem = (entry: LibraryItem) => {
    idCounter.current += 1
    const id = `${entry.kind}-${Date.now().toString(36)}-${idCounter.current}`
    const defaultWall: OpeningWall = entry.kind === 'window' ? 'top' : 'bottom'
    const item: PlannerItem = {
      id, kind: entry.kind, width: entry.width, depth: entry.depth, color: entry.color,
      x: widthCm / 2 + ((idCounter.current % 3) - 1) * 18,
      y: depthCm / 2 + ((idCounter.current % 2) ? 20 : -20),
      rotation: isOpening(entry.kind) ? openingAngles[defaultWall] : 0,
      wall: isOpening(entry.kind) ? defaultWall : undefined,
      flip: false,
    }
    setItems((current) => [...current, constrainItem(item)])
    setSelectedId(id)
    setFeedback(null)
  }
  const updateItem = (id: string, patch: Partial<PlannerItem>) => {
    setItems((current) => current.map((item) => item.id === id ? constrainItem({ ...item, ...patch }) : item))
  }
  const removeItem = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id))
    setSelectedId(null)
  }
  const clientToRoom = (clientX: number, clientY: number) => {
    const svg = svgRef.current
    const matrix = svg?.getScreenCTM()
    if (!svg || !matrix) return null
    const point = svg.createSVGPoint()
    point.x = clientX
    point.y = clientY
    const local = point.matrixTransform(matrix.inverse())
    return { x: (local.x - layout.x) / layout.scale, y: (local.y - layout.y) / layout.scale }
  }
  const startDrag = (event: PointerEvent<SVGGElement>, item: PlannerItem) => {
    if (event.button !== 0) return
    const point = clientToRoom(event.clientX, event.clientY)
    if (!point) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { id: item.id, pointerId: event.pointerId, offsetX: point.x - item.x, offsetY: point.y - item.y }
    setSelectedId(item.id)
  }
  const startResize = (event: PointerEvent<SVGGElement>, item: PlannerItem) => {
    if (event.button !== 0) return
    const point = clientToRoom(event.clientX, event.clientY)
    if (!point) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    resizeRef.current = { id: item.id, pointerId: event.pointerId, startX: point.x, startY: point.y, width: item.width, depth: item.depth }
    setSelectedId(item.id)
  }
  const movePointer = (event: PointerEvent<SVGSVGElement>) => {
    const resizing = resizeRef.current
    if (resizing && resizing.pointerId === event.pointerId) {
      const point = clientToRoom(event.clientX, event.clientY)
      const item = items.find((entry) => entry.id === resizing.id)
      if (!point || !item) return
      const angle = item.rotation * Math.PI / 180
      const deltaX = point.x - resizing.startX
      const deltaY = point.y - resizing.startY
      const localX = deltaX * Math.cos(angle) + deltaY * Math.sin(angle)
      const localY = -deltaX * Math.sin(angle) + deltaY * Math.cos(angle)
      updateItem(item.id, {
        width: Math.round(clamp(resizing.width + localX * 2, 20, 1000)),
        depth: isOpening(item.kind) ? resizing.depth : Math.round(clamp(resizing.depth + localY * 2, 20, 1000)),
      })
      return
    }
    const active = dragRef.current
    if (!active || active.pointerId !== event.pointerId) return
    const point = clientToRoom(event.clientX, event.clientY)
    if (!point) return
    const item = items.find((entry) => entry.id === active.id)
    if (item && isOpening(item.kind)) {
      const distances: Record<OpeningWall, number> = { top: Math.abs(point.y), right: Math.abs(widthCm - point.x), bottom: Math.abs(depthCm - point.y), left: Math.abs(point.x) }
      const wall = (Object.entries(distances) as [OpeningWall, number][]).sort((a, b) => a[1] - b[1])[0][0]
      updateItem(item.id, { wall, rotation: openingAngles[wall], x: point.x - active.offsetX, y: point.y - active.offsetY })
      return
    }
    updateItem(active.id, { x: point.x - active.offsetX, y: point.y - active.offsetY })
  }
  const stopDrag = (event: PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
    if (resizeRef.current?.pointerId === event.pointerId) resizeRef.current = null
  }
  const itemKeyDown = (event: KeyboardEvent<SVGGElement>, item: PlannerItem) => {
    const moves: Record<string, { x: number; y: number }> = {
      ArrowUp: { x: 0, y: -10 }, ArrowDown: { x: 0, y: 10 }, ArrowLeft: { x: -10, y: 0 }, ArrowRight: { x: 10, y: 0 },
    }
    if (moves[event.key]) {
      event.preventDefault()
      updateItem(item.id, { x: item.x + moves[event.key].x * (event.shiftKey ? .1 : 1), y: item.y + moves[event.key].y * (event.shiftKey ? .1 : 1) })
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault()
      if (isOpening(item.kind)) {
        const wall = nextOpeningWall[item.wall ?? openingFromAngle[item.rotation] ?? 'top']
        updateItem(item.id, { wall, rotation: openingAngles[wall] })
      } else updateItem(item.id, { rotation: (item.rotation + 90) % 360 })
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      removeItem(item.id)
    }
  }
  const resizeKeyDown = (event: KeyboardEvent<SVGGElement>, item: PlannerItem) => {
    if (!['+', '=', '-'].includes(event.key)) return
    event.preventDefault()
    event.stopPropagation()
    const delta = event.key === '-' ? -10 : 10
    updateItem(item.id, { width: clamp(item.width + delta, 20, 1000), depth: isOpening(item.kind) ? item.depth : clamp(item.depth + delta, 20, 1000) })
  }
  const resetPlan = () => {
    if (!window.confirm(t('هل تريد إعادة المخطط إلى التوزيع الأولي؟'))) return
    setRoomWidth(4.8)
    setRoomDepth(4.2)
    setRoomKind('living')
    setItems(initialItems)
    setSelectedId('initial-sofa')
    setFeedback(null)
    window.history.replaceState(null, '', window.location.pathname)
  }
  const designLink = () => `${window.location.origin}/design?p=${encodePlan({ v: 1, roomKind, roomWidth, roomDepth, items })}`
  const sendDesign = () => {
    if (!items.length) {
      setFeedback({ type: 'error', text: t('أضف قطعة واحدة على الأقل إلى المخطط.') })
      return
    }
    if (invalidItems.length) {
      setFeedback({ type: 'error', text: t('عدّل القطع التي تتجاوز حدود الغرفة قبل الإرسال.') })
      return
    }
    const url = designLink()
    const message = `${t('مرحباً فرشة، هذا رابط التصميم مع الرسمة والمقاسات:')}\n${url}`
    window.history.replaceState(null, '', url)
    const link = document.createElement('a')
    link.href = whatsappLink(message, settings.contact.whatsappNumber)
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setFeedback({ type: 'success', text: t('تم فتح واتساب برابط يحفظ الرسمة والمقاسات.') })
  }
  const rotateSelected = () => {
    if (!selected) return
    if (isOpening(selected.kind)) {
      const wall = nextOpeningWall[selected.wall ?? openingFromAngle[selected.rotation] ?? 'top']
      updateItem(selected.id, { wall, rotation: openingAngles[wall] })
      return
    }
    updateItem(selected.id, { rotation: (selected.rotation + 90) % 360 })
  }
  const selectedWidthMax = selected ? maxItemWidth(selected, widthCm, depthCm) : 1000
  const selectedDepthMax = selected && !isOpening(selected.kind) ? maxItemDepth(selected, widthCm, depthCm) : 1000
  const libraryButton = (entry: LibraryItem) => {
    const Icon = itemIcons[entry.kind]
    return <button type="button" key={entry.kind} onClick={() => addItem(entry)}><span className="planner-library-icon"><Icon size={20} strokeWidth={1.5} /></span><span className="planner-library-copy"><strong>{isHebrew ? entry.nameHe : entry.nameAr}</strong><small dir="ltr">{isOpening(entry.kind) ? `${entry.width} cm` : `${entry.width}×${entry.depth}`}</small></span><Plus className="planner-library-plus" size={16} /></button>
  }
  const SelectedIcon = selected ? itemIcons[selected.kind] : null
  const gridLines = []
  for (let x = 50; x < widthCm; x += 50) gridLines.push(<line key={`x-${x}`} x1={layout.x + x * layout.scale} y1={layout.y} x2={layout.x + x * layout.scale} y2={layout.y + depthCm * layout.scale} />)
  for (let y = 50; y < depthCm; y += 50) gridLines.push(<line key={`y-${y}`} x1={layout.x} y1={layout.y + y * layout.scale} x2={layout.x + widthCm * layout.scale} y2={layout.y + depthCm * layout.scale} />)

  return <section className="room-planner" id="room-planner" aria-labelledby="room-planner-title">
    <div className="room-planner-heading">
      <div><span>{t('مساحتك أمامك')}</span><h2 id="room-planner-title">{t('صمّم التوزيع الأولي')}</h2><p>{t('اسحب القطع باللمس أو الفأرة. بلوحة المفاتيح: الأسهم للتحريك، R للتدوير، Delete للحذف.')}</p></div>
      <button type="button" className="planner-reset" onClick={resetPlan}><RotateCcw size={17} />{t('إعادة المخطط')}</button>
    </div>

    <div className="planner-workspace">
      <div className="planner-controls">
        <fieldset className="planner-fieldset"><legend>{t('1. مقاسات الغرفة')}</legend>
          <label className="planner-field"><span>{t('نوع الغرفة')}</span><select value={roomKind} onChange={(event) => setRoomKind(event.target.value as RoomKind)}><option value="living">{t('غرفة معيشة')}</option><option value="bedroom">{t('غرفة نوم')}</option><option value="dining">{t('غرفة طعام')}</option></select></label>
          <div className="planner-dimensions">
            <label className="planner-field"><span>{t('العرض بالمتر')}</span><input type="number" min="2" max="12" step="0.1" inputMode="decimal" dir="ltr" value={roomWidth} onChange={(event) => setRoomWidth(clamp(Number(event.target.value) || 2, 2, 12))} /></label>
            <label className="planner-field"><span>{t('الطول بالمتر')}</span><input type="number" min="2" max="12" step="0.1" inputMode="decimal" dir="ltr" value={roomDepth} onChange={(event) => setRoomDepth(clamp(Number(event.target.value) || 2, 2, 12))} /></label>
          </div>
          <div className="planner-area"><Ruler size={18} /><span>{t('مساحة الغرفة')}</span><strong dir="ltr">{(roomWidth * roomDepth).toFixed(1)} m²</strong></div>
        </fieldset>

        <fieldset className="planner-fieldset"><legend>{t('2. أضف قطع الأثاث')}</legend>
          <div className="planner-library">{furnitureLibrary.map(libraryButton)}</div>
          <div className="planner-openings-heading"><span>{t('أبواب وشبابيك للرسم فقط')}</span><small>{t('لا تُحسب ضمن قطع الأثاث')}</small></div>
          <div className="planner-library planner-openings-library">{openingLibrary.map(libraryButton)}</div>
        </fieldset>

        <fieldset className="planner-fieldset planner-selected-editor"><legend>{t('3. القطعة المختارة')}</legend>
          {selected ? <>
            <div className="planner-selected-name"><span className="planner-selected-swatch" style={{ background: selected.color }} /><strong>{itemName(selected.kind)}</strong></div>
            <div className="planner-dimensions">
              <label className="planner-field"><span>{t(selected.kind === 'window' ? 'الطول بالسنتيمتر' : 'العرض بالسنتيمتر')}</span><DimensionInput key={`${selected.id}-width`} value={selected.width} max={selectedWidthMax} onValueChange={(width) => updateItem(selected.id, { width })} /></label>
              {!isOpening(selected.kind) && <label className="planner-field"><span>{t('العمق بالسنتيمتر')}</span><DimensionInput key={`${selected.id}-depth`} value={selected.depth} max={selectedDepthMax} onValueChange={(depth) => updateItem(selected.id, { depth })} /></label>}
            </div>
          </> : <p className="planner-empty-selection"><Move size={20} />{t('اختر قطعة من المخطط لتعديل أبعادها أو تدويرها.')}</p>}
        </fieldset>
      </div>

      <div className="planner-canvas-column">
        <div className="planner-canvas-meta"><span>{t(roomKindKey)}</span><span dir="ltr">{roomWidth.toFixed(1)} × {roomDepth.toFixed(1)} m</span><span>{t('{{count}} قطع', { count: furnitureItems.length })}</span></div>
        {selected && SelectedIcon && <div className="planner-canvas-actions"><span className="planner-canvas-selected"><SelectedIcon size={19} strokeWidth={1.6} /><strong>{itemName(selected.kind)}</strong></span><div><button type="button" onClick={rotateSelected}><RotateCw size={17} />{t(isOpening(selected.kind) ? 'نقل إلى جدار آخر' : 'تدوير 90°')}</button><button type="button" className="danger" onClick={() => removeItem(selected.id)}><Trash2 size={17} />{t('حذف القطعة')}</button></div></div>}
        <div className="planner-canvas-wrap">
          <svg ref={svgRef} className="planner-canvas" viewBox={viewBox} role="group" aria-label={t('مخطط الغرفة التفاعلي')} onPointerMove={movePointer} onPointerUp={stopDrag} onPointerCancel={stopDrag}>
            <defs><pattern id="planner-paper-dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#d6d6d6" /></pattern></defs>
            <rect width="780" height="560" fill="url(#planner-paper-dots)" />
            <g className="planner-grid">{gridLines}</g>
            <rect className="planner-room" x={layout.x} y={layout.y} width={widthCm * layout.scale} height={depthCm * layout.scale} />
            <text className="planner-dimension-label" x={layout.x + widthCm * layout.scale / 2} y={layout.y - 18} textAnchor="middle">{roomWidth.toFixed(1)} m</text>
            <text className="planner-dimension-label" x={layout.x - 20} y={layout.y + depthCm * layout.scale / 2} textAnchor="middle" transform={`rotate(-90 ${layout.x - 20} ${layout.y + depthCm * layout.scale / 2})`}>{roomDepth.toFixed(1)} m</text>
            {drawnItems.map((item) => {
              const width = item.width * layout.scale
              const depth = item.depth * layout.scale
              const invalid = invalidItems.some((entry) => entry.id === item.id)
              const opening = isOpening(item.kind)
              const showMeasureInside = width > 42 && depth > 22
              return <g key={item.id} className={`planner-item ${selectedId === item.id ? 'is-selected' : ''} ${invalid ? 'is-invalid' : ''} ${opening ? 'is-opening' : ''}`} style={{ color: item.color }} transform={`translate(${layout.x + item.x * layout.scale} ${layout.y + item.y * layout.scale}) rotate(${item.rotation})`} role="button" tabIndex={0} aria-label={opening ? `${itemName(item.kind)} ${item.width} cm` : `${itemName(item.kind)} ${item.width}×${item.depth}`} onPointerDown={(event) => startDrag(event, item)} onKeyDown={(event) => itemKeyDown(event, item)} onFocus={() => setSelectedId(item.id)}>
                <ItemShape item={item} scale={layout.scale} />
                <g className="planner-item-text" transform={`rotate(${-item.rotation})`}>
                  {opening ? <text className="planner-item-measure planner-opening-measure" y={item.kind === 'door' ? 58 : 22} textAnchor="middle" dominantBaseline="middle" style={{ direction: 'ltr', unicodeBidi: 'embed' }}>{item.width}</text> : showMeasureInside ? <text className="planner-item-measure" y={0} textAnchor="middle" dominantBaseline="middle" style={{ direction: 'ltr', unicodeBidi: 'embed' }}>{item.width}×{item.depth}</text> : <text className="planner-item-measure" y={depth / 2 + 14} textAnchor="middle" dominantBaseline="middle" style={{ direction: 'ltr', unicodeBidi: 'embed' }}>{item.width}×{item.depth}</text>}
                </g>
                {item.kind === 'door' && selectedId === item.id && <g className="planner-flip-control" transform="translate(0 27)" role="button" tabIndex={0} aria-label={t('عكس اتجاه الباب')} onPointerDown={(event) => { event.preventDefault(); event.stopPropagation() }} onClick={(event) => { event.stopPropagation(); updateItem(item.id, { flip: !item.flip }) }} onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    event.stopPropagation()
                    updateItem(item.id, { flip: !item.flip })
                  }
                }}>
                  <circle className="planner-flip-hit" r={22} />
                  <circle className="planner-flip-button" r={14} />
                  <path className="planner-flip-arrows" d="M -7 -3 H 7 M 3 -7 L 7 -3 L 3 1 M 7 5 H -7 M -3 1 L -7 5 L -3 9" />
                </g>}
                {selectedId === item.id && <g className="planner-resize-control" transform={`translate(${width / 2} ${opening ? 0 : depth / 2})`} role="button" tabIndex={0} aria-label={t('تكبير أو تصغير القطعة')} onPointerDown={(event) => startResize(event, item)} onKeyDown={(event) => resizeKeyDown(event, item)}>
                  <circle className="planner-resize-hit" r={22} />
                  <circle className="planner-resize-handle" r={7} />
                </g>}
              </g>
            })}
          </svg>
        </div>
        <p className="planner-gesture-hint"><Move size={17} />{t('اسحب القطعة لتحريكها، واسحب المقبض عند زاويتها لتكبيرها أو تصغيرها.')}</p>
        {invalidItems.length > 0 && <div className="planner-validation" role="alert"><AlertTriangle size={19} /><span>{t('هناك قطعة أكبر من أبعاد الغرفة أو اتجاهها الحالي. صغّرها أو غيّر أبعاد الغرفة.')}</span></div>}
      </div>
    </div>

    <div className="planner-share">
      <div className="planner-share-copy">
        <span>{t('رابط واحد يحفظ كل شيء')}</span>
        <h2>{t('أرسل الرسمة والمقاسات')}</h2>
        <p>{t('بدون اسم أو مدينة أو أي بيانات شخصية. يفتح الرابط نفس الغرفة والقطع والأبواب والشبابيك بقياساتها ومواقعها.')}</p>
      </div>
      <aside className="planner-summary" aria-label={t('ملخص التصميم')}>
        <span>{t('ملخصك جاهز')}</span><h3>{t(roomKindKey)}</h3>
        <dl><div><dt>{t('المقاسات')}</dt><dd dir="ltr">{roomWidth.toFixed(1)} × {roomDepth.toFixed(1)} m</dd></div><div><dt>{t('المساحة')}</dt><dd dir="ltr">{(roomWidth * roomDepth).toFixed(1)} m²</dd></div><div><dt>{t('القطع')}</dt><dd>{t('{{count}} قطع', { count: furnitureItems.length })}</dd></div></dl>
        <ul>{furnitureItems.slice(0, 5).map((item) => <li key={item.id}><span>{itemName(item.kind)}</span><small dir="ltr">{item.width}×{item.depth} cm</small></li>)}{furnitureItems.length > 5 && <li><span>{t('وقطع أخرى داخل المخطط')}</span><small>+{furnitureItems.length - 5}</small></li>}</ul>
        <button type="button" className="planner-send" onClick={sendDesign}><WhatsAppIcon size={22} /><span>{t('إرسال رابط التصميم عبر واتساب')}</span><Send size={18} /></button>
        <p>{t('لا يحتوي الرابط على بيانات شخصية؛ فقط الرسمة والقياسات.')}</p>
        {feedback && <div className={`planner-feedback ${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.type === 'error' ? <AlertTriangle size={18} /> : <WhatsAppIcon size={18} />}<span>{feedback.text}</span></div>}
      </aside>
    </div>
  </section>
}

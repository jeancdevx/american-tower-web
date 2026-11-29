import { geoMercator, geoPath } from 'd3-geo'
import type { GeoPermissibleObjects } from 'd3-geo'
import {
  ArrowLeft,
  MapPin,
  Maximize2,
  Play,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut
} from 'lucide-react'
import * as React from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'

import type {
  DepartmentSummary,
  DistrictRecord
} from '@/constants/districts.constants'

interface GeoJsonFeature {
  type: 'Feature'
  properties: Record<string, string>
  geometry: {
    type: 'Polygon' | 'MultiPolygon'
    coordinates: unknown
  }
}

interface GeoJsonCollection {
  type: 'FeatureCollection'
  features: GeoJsonFeature[]
}

type MapMetric = 'speed' | 'priority'

interface PeruMapProps {
  districts: readonly DistrictRecord[]
  departments: Record<string, DepartmentSummary>
  sourceQuarter: string
  targetQuarter: string
  isLoadingData: boolean
  dataError: string | null
  selectedUbigeo: string
  onSelectDistrict: (district: DistrictRecord) => void
  onQuickPredict: () => void
  isRunningInference: boolean
}

const SVG_WIDTH = 440
const SVG_HEIGHT = 540
const MIN_ZOOM = 1
const MAX_ZOOM = 8

const DEPT_LABEL_HIDE = new Set(['CALLAO', 'TUMBES', 'LAMBAYEQUE', 'MOQUEGUA'])

const DEPT_SHORT_LABELS: Record<string, string> = {
  AMAZONAS: 'AMA',
  ANCASH: 'ANC',
  APURIMAC: 'APU',
  AREQUIPA: 'ARE',
  AYACUCHO: 'AYA',
  CAJAMARCA: 'CAJ',
  CUSCO: 'CUS',
  HUANCAVELICA: 'HUV',
  HUANUCO: 'HUA',
  ICA: 'ICA',
  JUNIN: 'JUN',
  'LA LIBERTAD': 'LIB',
  LIMA: 'LIM',
  LORETO: 'LOR',
  'MADRE DE DIOS': 'MDD',
  PASCO: 'PAS',
  PIURA: 'PIU',
  PUNO: 'PUN',
  'SAN MARTIN': 'SAM',
  TACNA: 'TAC',
  UCAYALI: 'UCA'
}

function getSpeedColor(speed: number | null | undefined): string {
  if (speed === null || speed === undefined || !Number.isFinite(speed)) {
    return '#141722'
  }

  if (speed < 18) return '#e11d48'

  if (speed < 25) return '#f59e0b'

  if (speed < 33) return '#8b5cf6'

  if (speed < 44) return '#3b82f6'

  return '#10b981'
}

function getPriorityColor(priority: number | null | undefined): string {
  if (
    priority === null ||
    priority === undefined ||
    !Number.isFinite(priority)
  ) {
    return '#141722'
  }

  if (priority >= 70) return '#e11d48'

  if (priority >= 58) return '#f59e0b'

  if (priority >= 46) return '#a78bfa'

  if (priority >= 34) return '#3b82f6'

  return '#1e293b'
}

function getDistrictAvgPriority(district: DistrictRecord): number | null {
  const vals = Object.values(district.published_predictions)
    .map(p => p.indice_prioridad)
    .filter((v): v is number => v !== null && Number.isFinite(v))

  if (vals.length === 0) return null

  return vals.reduce((a, b) => a + b, 0) / vals.length
}

function formatPop(n: number): string {
  return new Intl.NumberFormat('es-PE').format(Math.round(n))
}

export default function PeruMap({
  districts,
  departments,
  sourceQuarter,
  targetQuarter,
  isLoadingData,
  dataError,
  selectedUbigeo,
  onSelectDistrict,
  onQuickPredict,
  isRunningInference
}: PeruMapProps) {
  const [deptGeo, setDeptGeo] = React.useState<GeoJsonCollection | null>(null)
  const [distGeo, setDistGeo] = React.useState<GeoJsonCollection | null>(null)
  const [geoError, setGeoError] = React.useState<string | null>(null)
  const [focusedDept, setFocusedDept] = React.useState<string | null>(null)
  const [metric, setMetric] = React.useState<MapMetric>('speed')
  const [searchQuery, setSearchQuery] = React.useState('')
  const [hoveredDept, setHoveredDept] = React.useState<string | null>(null)
  const [hoveredUbigeo, setHoveredUbigeo] = React.useState<string | null>(null)
  const [zoom, setZoom] = React.useState(1)
  const [pan, setPan] = React.useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = React.useState(false)
  const mapContainerRef = React.useRef<HTMLDivElement | null>(null)
  const dragStartRef = React.useRef<{
    x: number
    y: number
    panX: number
    panY: number
    moved: boolean
  } | null>(null)

  React.useEffect(() => {
    let active = true

    Promise.all([
      fetch('/geo/peru_departments.geojson').then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)

        return r.json() as Promise<GeoJsonCollection>
      }),
      fetch('/geo/peru_districts.geojson').then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)

        return r.json() as Promise<GeoJsonCollection>
      })
    ])
      .then(([depts, dists]) => {
        if (!active) return

        setDeptGeo(depts)
        setDistGeo(dists)
      })
      .catch(err => {
        if (!active) return

        setGeoError(
          err instanceof Error
            ? err.message
            : 'No se pudo cargar la cartografía oficial.'
        )
      })

    return () => {
      active = false
    }
  }, [])

  const resetViewport = React.useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  React.useEffect(() => {
    resetViewport()
  }, [focusedDept, resetViewport])

  const districtByUbigeo = React.useMemo(() => {
    const map = new Map<string, DistrictRecord>()

    for (const d of districts) {
      map.set(d.ubigeo, d)
    }

    return map
  }, [districts])

  const deptNamesSorted = React.useMemo(
    () => Object.keys(departments).sort((a, b) => a.localeCompare(b)),
    [departments]
  )

  const deptPriorityMap = React.useMemo(() => {
    const acc = new Map<string, { sum: number; count: number }>()

    for (const d of districts) {
      const prio = getDistrictAvgPriority(d)

      if (prio === null) continue

      const entry = acc.get(d.departamento) ?? { sum: 0, count: 0 }

      entry.sum += prio
      entry.count += 1
      acc.set(d.departamento, entry)
    }

    const out: Record<string, number | null> = {}

    for (const [k, v] of acc.entries()) {
      out[k] = v.count > 0 ? v.sum / v.count : null
    }

    return out
  }, [districts])

  const selectedDistrict = districtByUbigeo.get(selectedUbigeo) ?? null

  const nationalPaths = React.useMemo(() => {
    if (!deptGeo) return []

    const projection = geoMercator().fitExtent(
      [
        [22, 22],
        [SVG_WIDTH - 22, SVG_HEIGHT - 22]
      ],
      deptGeo as unknown as GeoPermissibleObjects
    )
    const pathGen = geoPath(projection)

    return deptGeo.features.map(feature => {
      const name = String(feature.properties.departamento || '').toUpperCase()
      const centroid = pathGen.centroid(
        feature as unknown as GeoPermissibleObjects
      )

      return {
        name,
        d: pathGen(feature as unknown as GeoPermissibleObjects) || '',
        centroid:
          Array.isArray(centroid) &&
          Number.isFinite(centroid[0]) &&
          Number.isFinite(centroid[1])
            ? centroid
            : null
      }
    })
  }, [deptGeo])

  const departmentDistrictPaths = React.useMemo(() => {
    if (!distGeo || !focusedDept) return []

    const filtered: GeoJsonCollection = {
      type: 'FeatureCollection',
      features: distGeo.features.filter(
        f =>
          String(f.properties.departamento || '').toUpperCase() === focusedDept
      )
    }

    if (filtered.features.length === 0) return []

    const projection = geoMercator().fitExtent(
      [
        [28, 28],
        [SVG_WIDTH - 28, SVG_HEIGHT - 28]
      ],
      filtered as unknown as GeoPermissibleObjects
    )
    const pathGen = geoPath(projection)

    return filtered.features.map(feature => {
      const centroid = pathGen.centroid(
        feature as unknown as GeoPermissibleObjects
      )

      return {
        ubigeo: String(feature.properties.ubigeo || '').padStart(6, '0'),
        distrito: String(feature.properties.distrito || ''),
        d: pathGen(feature as unknown as GeoPermissibleObjects) || '',
        centroid:
          Array.isArray(centroid) &&
          Number.isFinite(centroid[0]) &&
          Number.isFinite(centroid[1])
            ? centroid
            : null
      }
    })
  }, [distGeo, focusedDept])

  const selectedDistrictPath = React.useMemo(
    () =>
      departmentDistrictPaths.find(item => item.ubigeo === selectedUbigeo) ??
      null,
    [departmentDistrictPaths, selectedUbigeo]
  )

  const searchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    if (!q) {
      if (focusedDept) {
        return districts
          .filter(d => d.departamento === focusedDept)
          .sort((a, b) => b.tests_t - a.tests_t)
          .slice(0, 8)
      }

      return districts
        .filter(d => d.has_telemetry)
        .sort((a, b) => b.poblacion_2020 - a.poblacion_2020)
        .slice(0, 8)
    }

    return districts
      .filter(
        d =>
          d.distrito.toLowerCase().includes(q) ||
          d.provincia.toLowerCase().includes(q) ||
          d.departamento.toLowerCase().includes(q) ||
          d.ubigeo.includes(q)
      )
      .slice(0, 10)
  }, [districts, searchQuery, focusedDept])

  const hoveredDistrict = hoveredUbigeo
    ? (districtByUbigeo.get(hoveredUbigeo) ?? null)
    : null
  const hoveredDeptSummary = hoveredDept ? departments[hoveredDept] : null

  const handleChooseDistrict = (district: DistrictRecord) => {
    setFocusedDept(district.departamento)
    onSelectDistrict(district)
  }

  React.useEffect(() => {
    const el = mapContainerRef.current

    if (!el) return

    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()

      const factor = e.deltaY < 0 ? 1.25 : 0.8

      setZoom(prev => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev * factor))

        if (next <= 1.01) {
          setPan({ x: 0, y: 0 })

          return 1
        }

        return Number(next.toFixed(2))
      })
    }

    el.addEventListener('wheel', onNativeWheel, { passive: false })

    return () => el.removeEventListener('wheel', onNativeWheel)
  }, [])

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return

    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false
    }
  }

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current) return

    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragStartRef.current.moved = true
    }

    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy
    })
  }

  const handlePointerUp = () => {
    setIsDragging(false)
    setTimeout(() => {
      dragStartRef.current = null
    }, 0)
  }

  const wasDragged = () => Boolean(dragStartRef.current?.moved)

  const transformStyle = `translate(${SVG_WIDTH / 2 + pan.x}, ${SVG_HEIGHT / 2 + pan.y}) scale(${zoom}) translate(${-SVG_WIDTH / 2}, ${-SVG_HEIGHT / 2})`

  return (
    <section id='peru-map-section' className='scroll-mt-10 space-y-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex items-start gap-4'>
          <span className='step-index is-active'>01</span>
          <div className='space-y-1'>
            <h2 className='text-[clamp(1.2rem,3vw,1.45rem)] leading-[1.3] font-semibold tracking-[-0.025em] text-white'>
              Explora el mapa territorial del Perú
            </h2>
            <p className='text-sm text-muted-foreground'>
              Selecciona un departamento y luego un distrito para cargar sus
              mediciones reales de {sourceQuarter}.
            </p>
          </div>
        </div>

        <div className='inline-flex rounded-[9px] border border-white/10 bg-[#0b0c12] p-1 text-xs'>
          <button
            type='button'
            onClick={() => setMetric('speed')}
            className={`cursor-pointer rounded-[6px] px-3 py-1.5 font-medium transition-colors ${
              metric === 'speed'
                ? 'bg-white text-[#060609]'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            Velocidad {sourceQuarter}
          </button>
          <button
            type='button'
            onClick={() => setMetric('priority')}
            className={`cursor-pointer rounded-[6px] px-3 py-1.5 font-medium transition-colors ${
              metric === 'priority'
                ? 'bg-white text-[#060609]'
                : 'text-muted-foreground hover:text-white'
            }`}
          >
            Prioridad {targetQuarter}
          </button>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-5 lg:grid-cols-[1.15fr_0.85fr]'>
        {/* Interactive INEI Choropleth Map Canvas */}
        <div className='relative flex flex-col justify-between overflow-hidden rounded-[14px] border border-white/10 bg-[#0b0c12] p-4 sm:p-5'>
          <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              {focusedDept ? (
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => {
                    setFocusedDept(null)
                    setHoveredUbigeo(null)
                  }}
                >
                  <ArrowLeft className='size-3.5' />
                  Todo el Perú
                </Button>
              ) : (
                <span className='font-mono-tech text-xs text-muted-foreground'>
                  25 departamentos · 1,890 distritos INEI
                </span>
              )}
              {focusedDept && (
                <span className='font-pixel text-xs tracking-wide text-[#a78bfa]'>
                  {focusedDept}
                </span>
              )}
            </div>

            <div className='flex items-center gap-2'>
              {deptNamesSorted.length > 0 && (
                <Select
                  value={focusedDept ?? '__ALL__'}
                  onValueChange={val => {
                    setFocusedDept(val === '__ALL__' ? null : val)
                    setHoveredDept(null)
                    setHoveredUbigeo(null)
                  }}
                >
                  <SelectTrigger className='h-8 w-[165px] text-xs'>
                    <SelectValue placeholder='Todo el Perú' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='__ALL__'>Todo el Perú (25)</SelectItem>
                    {deptNamesSorted.map(dept => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <div
            ref={mapContainerRef}
            className='relative flex min-h-[400px] items-center justify-center overflow-hidden overscroll-contain rounded-[10px] border border-white/6 bg-[#07080e] sm:min-h-[470px]'
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
              backgroundSize: '18px 18px'
            }}
          >
            {/* Zoom Controls */}
            <div className='absolute top-2.5 right-2.5 z-10 flex flex-col gap-1'>
              <button
                type='button'
                onClick={() =>
                  setZoom(prev =>
                    Math.min(MAX_ZOOM, Number((prev * 1.4).toFixed(2)))
                  )
                }
                aria-label='Acercar mapa'
                className='flex size-7 cursor-pointer items-center justify-center rounded-[7px] border border-white/12 bg-[#0b0c12]/90 text-[#c5c9d4] backdrop-blur-sm hover:border-white/30 hover:text-white'
              >
                <ZoomIn className='size-3.5' />
              </button>
              <button
                type='button'
                onClick={() =>
                  setZoom(prev => {
                    const next = Math.max(
                      MIN_ZOOM,
                      Number((prev / 1.4).toFixed(2))
                    )

                    if (next <= 1.01) {
                      setPan({ x: 0, y: 0 })

                      return 1
                    }

                    return next
                  })
                }
                aria-label='Alejar mapa'
                className='flex size-7 cursor-pointer items-center justify-center rounded-[7px] border border-white/12 bg-[#0b0c12]/90 text-[#c5c9d4] backdrop-blur-sm hover:border-white/30 hover:text-white'
              >
                <ZoomOut className='size-3.5' />
              </button>
              {zoom > 1 && (
                <button
                  type='button'
                  onClick={resetViewport}
                  aria-label='Restablecer zoom'
                  className='flex size-7 cursor-pointer items-center justify-center rounded-[7px] border border-white/12 bg-[#0b0c12]/90 text-[#c5c9d4] backdrop-blur-sm hover:border-white/30 hover:text-white'
                >
                  <Maximize2 className='size-3' />
                </button>
              )}
            </div>

            {geoError ? (
              <p className='text-xs text-rose-400'>
                Error cargando cartografía: {geoError}
              </p>
            ) : !deptGeo || !distGeo ? (
              <p className='font-mono-tech text-xs text-muted-foreground'>
                Cargando polígonos oficiales del Perú...
              </p>
            ) : (
              <svg
                viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                className={`h-auto max-h-[470px] w-full select-none ${
                  zoom > 1
                    ? isDragging
                      ? 'cursor-grabbing'
                      : 'cursor-grab'
                    : ''
                }`}
                role='img'
                aria-label={
                  focusedDept
                    ? `Mapa de distritos de ${focusedDept}`
                    : 'Mapa interactivo de departamentos del Perú'
                }
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
              >
                <g transform={transformStyle}>
                  {!focusedDept ? (
                    <>
                      {nationalPaths.map(item => {
                        const summary = departments[item.name]
                        const isHovered = hoveredDept === item.name
                        const hasSelected =
                          selectedDistrict?.departamento === item.name
                        const fill =
                          metric === 'speed'
                            ? getSpeedColor(summary?.median_vel_t)
                            : getPriorityColor(deptPriorityMap[item.name])

                        return (
                          <path
                            key={item.name}
                            d={item.d}
                            fill={fill}
                            fillOpacity={
                              isHovered ? 0.96 : hasSelected ? 0.9 : 0.76
                            }
                            stroke={
                              isHovered
                                ? '#ffffff'
                                : hasSelected
                                  ? '#c4b5fd'
                                  : '#090a10'
                            }
                            strokeWidth={
                              (isHovered ? 1.8 : hasSelected ? 1.4 : 0.75) /
                              zoom
                            }
                            vectorEffect='non-scaling-stroke'
                            className='cursor-pointer transition-opacity duration-150'
                            onMouseEnter={() => setHoveredDept(item.name)}
                            onMouseLeave={() => setHoveredDept(null)}
                            onClick={() => {
                              if (wasDragged()) return

                              setFocusedDept(item.name)
                              setHoveredDept(null)
                            }}
                          />
                        )
                      })}

                      {/* Clean subtle department code labels */}
                      {nationalPaths.map(item => {
                        if (
                          !item.centroid ||
                          DEPT_LABEL_HIDE.has(item.name) ||
                          !DEPT_SHORT_LABELS[item.name]
                        ) {
                          return null
                        }

                        return (
                          <text
                            key={`lbl-${item.name}`}
                            x={item.centroid[0]}
                            y={item.centroid[1]}
                            textAnchor='middle'
                            dominantBaseline='central'
                            fill='#f8fafc'
                            fillOpacity={0.78}
                            fontSize={8 / zoom}
                            fontFamily='var(--font-mono)'
                            style={{
                              pointerEvents: 'none',
                              textShadow: '0 1px 3px rgba(0,0,0,0.9)'
                            }}
                          >
                            {DEPT_SHORT_LABELS[item.name]}
                          </text>
                        )
                      })}
                    </>
                  ) : (
                    <>
                      {departmentDistrictPaths.map(item => {
                        const rec = districtByUbigeo.get(item.ubigeo)
                        const isSelected = item.ubigeo === selectedUbigeo
                        const isHovered = item.ubigeo === hoveredUbigeo
                        const fill =
                          metric === 'speed'
                            ? getSpeedColor(rec?.vel_t)
                            : getPriorityColor(
                                rec ? getDistrictAvgPriority(rec) : null
                              )

                        return (
                          <path
                            key={item.ubigeo}
                            d={item.d}
                            fill={fill}
                            fillOpacity={
                              isSelected ? 1 : isHovered ? 0.94 : 0.76
                            }
                            stroke={
                              isSelected
                                ? '#ffffff'
                                : isHovered
                                  ? '#e2e8f0'
                                  : '#08090f'
                            }
                            strokeWidth={
                              (isSelected ? 2 : isHovered ? 1.25 : 0.55) / zoom
                            }
                            vectorEffect='non-scaling-stroke'
                            className='cursor-pointer transition-opacity duration-150'
                            onMouseEnter={() => setHoveredUbigeo(item.ubigeo)}
                            onMouseLeave={() => setHoveredUbigeo(null)}
                            onClick={() => {
                              if (wasDragged()) return

                              if (rec) onSelectDistrict(rec)
                            }}
                          />
                        )
                      })}

                      {/* Pin marker on active selected district */}
                      {selectedDistrictPath?.centroid && (
                        <g pointerEvents='none'>
                          <circle
                            cx={selectedDistrictPath.centroid[0]}
                            cy={selectedDistrictPath.centroid[1]}
                            r={6 / zoom}
                            fill='#ffffff'
                            fillOpacity={0.22}
                            stroke='#ffffff'
                            strokeWidth={1.2 / zoom}
                          />
                          <circle
                            cx={selectedDistrictPath.centroid[0]}
                            cy={selectedDistrictPath.centroid[1]}
                            r={2.2 / zoom}
                            fill='#ffffff'
                          />
                        </g>
                      )}
                    </>
                  )}
                </g>
              </svg>
            )}

            {/* Subtle Hover HUD */}
            {(hoveredDistrict || hoveredDept) && (
              <div className='pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between gap-3 rounded-[10px] border border-white/15 bg-[#06070c]/92 px-3.5 py-2.5 backdrop-blur-md'>
                {hoveredDistrict ? (
                  <>
                    <div className='min-w-0'>
                      <p className='truncate text-xs font-semibold text-white'>
                        {hoveredDistrict.distrito}
                      </p>
                      <p className='font-mono-tech truncate text-[11px] text-muted-foreground'>
                        {hoveredDistrict.provincia} · UBIGEO{' '}
                        {hoveredDistrict.ubigeo}
                      </p>
                    </div>
                    <div className='shrink-0 text-right'>
                      <p className='font-pixel text-sm text-white'>
                        {hoveredDistrict.vel_t !== null
                          ? `${hoveredDistrict.vel_t.toFixed(1)} Mbps`
                          : 'Sin dato'}
                      </p>
                      <p className='font-mono-tech text-[10px] text-muted-foreground'>
                        {hoveredDistrict.tests_t} pruebas
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className='min-w-0'>
                      <p className='truncate text-xs font-semibold text-white'>
                        {hoveredDept}
                      </p>
                      <p className='font-mono-tech text-[11px] text-muted-foreground'>
                        {hoveredDeptSummary
                          ? `${hoveredDeptSummary.observed_districts} / ${hoveredDeptSummary.total_districts} distritos con señal`
                          : 'Región del Perú'}
                      </p>
                    </div>
                    <div className='shrink-0 text-right'>
                      <p className='font-pixel text-sm text-white'>
                        {hoveredDeptSummary?.median_vel_t !== null &&
                        hoveredDeptSummary?.median_vel_t !== undefined
                          ? `${hoveredDeptSummary.median_vel_t.toFixed(1)} Mbps`
                          : '—'}
                      </p>
                      <p className='font-mono-tech text-[10px] text-muted-foreground'>
                        mediana {sourceQuarter}
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Color Scale Legend */}
          <div className='mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-muted-foreground'>
            <div className='flex items-center gap-2'>
              <span className='font-mono-tech'>
                {metric === 'speed' ? 'Mbps:' : 'Prioridad:'}
              </span>
              {(metric === 'speed'
                ? [
                    { color: '#e11d48', label: '<18' },
                    { color: '#f59e0b', label: '18–25' },
                    { color: '#8b5cf6', label: '25–33' },
                    { color: '#3b82f6', label: '33–44' },
                    { color: '#10b981', label: '44+' }
                  ]
                : [
                    { color: '#1e293b', label: '<34' },
                    { color: '#3b82f6', label: '34–46' },
                    { color: '#a78bfa', label: '46–58' },
                    { color: '#f59e0b', label: '58–70' },
                    { color: '#e11d48', label: '70+' }
                  ]
              ).map(swatch => (
                <span
                  key={swatch.label}
                  className='inline-flex items-center gap-1'
                >
                  <span
                    className='inline-block size-2.5 rounded-[2px]'
                    style={{ backgroundColor: swatch.color }}
                  />
                  <span className='font-mono-tech text-[10px]'>
                    {swatch.label}
                  </span>
                </span>
              ))}
            </div>
            <span className='inline-flex items-center gap-1'>
              <span className='inline-block size-2.5 rounded-[2px] border border-white/15 bg-[#141722]' />
              <span className='font-mono-tech text-[10px]'>Sin dato</span>
            </span>
          </div>
        </div>

        {/* Right Side: Live 1,890 District Search + Selected District Inspector */}
        <div className='flex flex-col gap-4'>
          <div className='rounded-[14px] border border-white/10 bg-[#0b0c12] p-4'>
            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder='Buscar entre 1,890 distritos o UBIGEO...'
                className='h-9 pl-9 text-xs'
              />
            </div>

            {dataError ? (
              <p className='mt-3 text-xs text-rose-400'>{dataError}</p>
            ) : isLoadingData ? (
              <p className='font-mono-tech mt-3 text-xs text-muted-foreground'>
                Conectando con datos de producción...
              </p>
            ) : (
              <div className='mt-3 max-h-[215px] space-y-1 overflow-y-auto pr-1'>
                {searchResults.map(district => {
                  const isActive = district.ubigeo === selectedUbigeo

                  return (
                    <button
                      key={district.ubigeo}
                      type='button'
                      onClick={() => handleChooseDistrict(district)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border px-3 py-2 text-left transition-all ${
                        isActive
                          ? 'border-[#a78bfa]/70 bg-[#a78bfa]/14 text-white'
                          : 'border-transparent bg-transparent text-[#c5c9d4] hover:border-white/10 hover:bg-white/[0.03] hover:text-white'
                      }`}
                    >
                      <div className='min-w-0'>
                        <p className='truncate text-xs font-medium'>
                          {district.distrito}
                        </p>
                        <p className='font-mono-tech truncate text-[10px] text-muted-foreground'>
                          {district.provincia}, {district.departamento} ·{' '}
                          {district.ubigeo}
                        </p>
                      </div>
                      <span className='font-mono-tech shrink-0 text-[11px] tabular-nums'>
                        {district.vel_t !== null
                          ? `${district.vel_t.toFixed(1)} Mbps`
                          : 'Sin señal'}
                      </span>
                    </button>
                  )
                })}
                {searchResults.length === 0 && (
                  <p className='py-4 text-center text-xs text-muted-foreground'>
                    Sin coincidencias para &ldquo;{searchQuery}&rdquo;.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Active District Summary Card */}
          {selectedDistrict && (
            <div className='flex flex-1 flex-col justify-between rounded-[14px] border border-white/10 bg-[#0b0c12] p-5'>
              <div className='space-y-4'>
                <div className='flex items-start justify-between gap-3'>
                  <div className='min-w-0'>
                    <div className='flex items-center gap-1.5 text-[#a78bfa]'>
                      <MapPin className='size-3.5 shrink-0' />
                      <span className='font-mono-tech text-[11px]'>
                        UBIGEO {selectedDistrict.ubigeo}
                      </span>
                    </div>
                    <h3 className='mt-1 truncate text-base font-semibold text-white'>
                      {selectedDistrict.distrito}
                    </h3>
                    <p className='text-xs text-muted-foreground'>
                      {selectedDistrict.provincia},{' '}
                      {selectedDistrict.departamento}
                    </p>
                  </div>
                  <span
                    className={`font-mono-tech shrink-0 rounded-[5px] border px-2 py-0.5 text-[10px] ${
                      selectedDistrict.has_telemetry
                        ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
                    }`}
                  >
                    {selectedDistrict.has_telemetry
                      ? 'Con telemetría'
                      : 'Sin telemetría'}
                  </span>
                </div>

                <div className='grid grid-cols-2 gap-3'>
                  <div className='rounded-[10px] border border-white/8 bg-[#07080d] p-3'>
                    <p className='text-[11px] text-muted-foreground'>
                      Descarga {sourceQuarter}
                    </p>
                    <p className='mt-1 font-pixel text-lg text-white'>
                      {selectedDistrict.vel_t !== null
                        ? `${selectedDistrict.vel_t.toFixed(1)}`
                        : '—'}
                      <span className='font-mono-tech ml-1 text-[11px] text-muted-foreground'>
                        Mbps
                      </span>
                    </p>
                  </div>
                  <div className='rounded-[10px] border border-white/8 bg-[#07080d] p-3'>
                    <p className='text-[11px] text-muted-foreground'>
                      Población
                    </p>
                    <p className='mt-1 font-pixel text-lg text-white'>
                      {formatPop(selectedDistrict.poblacion_2020)}
                    </p>
                  </div>
                  <div className='rounded-[10px] border border-white/8 bg-[#07080d] p-3'>
                    <p className='text-[11px] text-muted-foreground'>
                      Pruebas / Teselas
                    </p>
                    <p className='font-mono-tech mt-1 text-sm text-white tabular-nums'>
                      {selectedDistrict.tests_t} ·{' '}
                      {selectedDistrict.teselas_observadas_t}
                    </p>
                  </div>
                  <div className='rounded-[10px] border border-white/8 bg-[#07080d] p-3'>
                    <p className='text-[11px] text-muted-foreground'>
                      Cobertura 4G
                    </p>
                    <p className='font-mono-tech mt-1 text-sm text-white tabular-nums'>
                      {selectedDistrict.pct_cobertura_4g !== null
                        ? `${selectedDistrict.pct_cobertura_4g.toFixed(1)}%`
                        : 'Sin reporte'}
                    </p>
                  </div>
                </div>
              </div>

              <div className='mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-4'>
                <span className='inline-flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                  <Sparkles className='size-3.5 text-[#a78bfa]' />
                  Variables cargadas en tabla
                </span>
                <Button
                  type='button'
                  variant='pixel'
                  size='sm'
                  onClick={onQuickPredict}
                  disabled={isRunningInference}
                >
                  <Play className='size-3.5 fill-current' />
                  Predecir
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

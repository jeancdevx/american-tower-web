import {
  AlertCircle,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  Settings2
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip'

import type { FeatureVector } from '@/helpers/features.helpers'

import { PERU_DEPARTMENTS } from '@/constants/departments.constants'
import {
  DISTRICT_PRESETS,
  type RawDistrictInput
} from '@/constants/districts.constants'
import type { FeatureSpec } from '@/constants/features.constants'
import type { ModelId } from '@/constants/models.constants'
import { MODELS, MODEL_MAP } from '@/constants/models.constants'

interface FeatureTableProps {
  selectedModels: readonly ModelId[]
  activeTab: 'all' | ModelId
  onTabChange: (tab: 'all' | ModelId) => void
  activePresetId: string
  onApplyPreset: (presetId: string) => void
  rawInput: RawDistrictInput
  onUpdateRaw: <K extends keyof RawDistrictInput>(
    field: K,
    value: RawDistrictInput[K]
  ) => void
  autoDerive: boolean
  onToggleAutoDerive: (checked: boolean) => void
  effectiveFeatures: FeatureVector
  visibleFeatures: readonly FeatureSpec[]
  onUpdateDirectFeature: (key: string, value: string | number) => void
  validationErrors: readonly string[]
  isRunning: boolean
  onReset: () => void
  onOpenEndpoint: () => void
  onRunInference: () => void
}

export default function FeatureTable({
  selectedModels,
  activeTab,
  onTabChange,
  activePresetId,
  onApplyPreset,
  rawInput,
  onUpdateRaw,
  autoDerive,
  onToggleAutoDerive,
  effectiveFeatures,
  visibleFeatures,
  onUpdateDirectFeature,
  validationErrors,
  isRunning,
  onReset,
  onOpenEndpoint,
  onRunInference
}: FeatureTableProps) {
  return (
    <section id='feature-table-section' className='scroll-mt-10 space-y-6'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex items-start gap-4'>
          <span className='step-index is-active'>02</span>
          <div className='space-y-1'>
            <h2 className='text-[clamp(1.2rem,3vw,1.45rem)] leading-[1.3] font-semibold tracking-[-0.025em] text-white'>
              Completa las variables del distrito
            </h2>
            <p className='text-sm text-muted-foreground'>
              Usa un distrito de ejemplo o ajusta cada valor en la tabla.
            </p>
          </div>
        </div>

        <div className='flex items-center gap-2.5 pt-1'>
          <Label
            htmlFor='auto-derive-switch'
            className='cursor-pointer text-xs text-muted-foreground'
          >
            Cálculo automático
          </Label>
          <Switch
            id='auto-derive-switch'
            checked={autoDerive}
            onCheckedChange={onToggleAutoDerive}
          />
        </div>
      </div>

      {/* Quick District Presets */}
      <div className='flex flex-wrap items-center gap-2'>
        {DISTRICT_PRESETS.map(preset => {
          const active = activePresetId === preset.id

          return (
            <button
              key={preset.id}
              type='button'
              onClick={() => onApplyPreset(preset.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-xs transition-all ${
                active
                  ? 'border-[#a78bfa]/70 bg-[#a78bfa]/15 text-white'
                  : 'border-white/10 bg-[#0b0c12] text-[#c5c9d4] hover:border-white/30 hover:text-white'
              }`}
            >
              <span className='font-medium'>{preset.name}</span>
              <span className='text-[11px] text-muted-foreground'>
                {preset.region}
              </span>
            </button>
          )
        })}
      </div>

      {/* Base District Measurements (shown cleanly when Auto-derive is active) */}
      {autoDerive && (
        <div className='rounded-[14px] border border-white/10 bg-[#0b0c12] p-5'>
          <div className='grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>Departamento</Label>
              <Select
                value={rawInput.departamento}
                onValueChange={val => onUpdateRaw('departamento', val)}
              >
                <SelectTrigger className='h-9'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERU_DEPARTMENTS.map(dept => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Trimestre base</Label>
              <Select
                value={String(rawInput.quarter)}
                onValueChange={val => onUpdateRaw('quarter', Number(val))}
              >
                <SelectTrigger className='h-9'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='1'>T1 → estima T2</SelectItem>
                  <SelectItem value='2'>T2 → estima T3</SelectItem>
                  <SelectItem value='3'>T3 → estima T4</SelectItem>
                  <SelectItem value='4'>T4 → estima T1</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>UBIGEO</Label>
              <Input
                value={rawInput.ubigeo}
                maxLength={6}
                onChange={e =>
                  onUpdateRaw('ubigeo', e.target.value.replace(/\D/g, ''))
                }
                className='h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Velocidad actual (Mbps)</Label>
              <Input
                type='number'
                step='0.01'
                min='0.01'
                value={rawInput.vel_t}
                onChange={e => onUpdateRaw('vel_t', Number(e.target.value))}
                className='h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Velocidad previa t-1 (Mbps)</Label>
              <Input
                type='number'
                step='0.01'
                min='0'
                value={rawInput.vel_lag1}
                onChange={e => onUpdateRaw('vel_lag1', Number(e.target.value))}
                className='h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Promedio últimos 4T (Mbps)</Label>
              <Input
                type='number'
                step='0.01'
                min='0.01'
                value={rawInput.vel_media_4t}
                onChange={e =>
                  onUpdateRaw('vel_media_4t', Number(e.target.value))
                }
                className='h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Mediana regional (Mbps)</Label>
              <Input
                type='number'
                step='0.01'
                min='0.5'
                value={rawInput.vel_mediana_depto_t}
                onChange={e =>
                  onUpdateRaw('vel_mediana_depto_t', Number(e.target.value))
                }
                className='h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Pruebas registradas</Label>
              <Input
                type='number'
                step='1'
                min='1'
                value={rawInput.tests}
                onChange={e => onUpdateRaw('tests', Number(e.target.value))}
                className='h-9'
              />
            </div>

            <div className='space-y-1.5'>
              <Label className='text-xs'>Población estimada</Label>
              <Input
                type='number'
                step='1'
                min='0'
                value={rawInput.poblacion_2020}
                onChange={e =>
                  onUpdateRaw('poblacion_2020', Number(e.target.value))
                }
                className='h-9'
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Feature Matrix Table */}
      <div className='overflow-hidden rounded-[14px] border border-white/10 bg-[#0b0c12]'>
        <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5'>
          <Tabs
            value={activeTab}
            onValueChange={val => onTabChange(val as 'all' | ModelId)}
          >
            <TabsList>
              <TabsTrigger value='all'>
                Todas ({visibleFeatures.length})
              </TabsTrigger>
              {MODELS.map(model => (
                <TabsTrigger key={model.id} value={model.id}>
                  <span
                    className='inline-block size-1.5 rounded-none'
                    style={{ backgroundColor: model.accent }}
                  />
                  <span>{model.shortName}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <span className='font-mono-tech text-[11px] text-muted-foreground'>
            {autoDerive ? 'Derivadas sincronizadas' : 'Edición manual activa'}
          </span>
        </div>

        <div className='max-h-[460px] overflow-y-auto'>
          <Table>
            <TableHeader className='sticky top-0 z-10 bg-[#08090f]'>
              <TableRow>
                <TableHead className='px-5'>Variable</TableHead>
                <TableHead className='hidden sm:table-cell'>Modelos</TableHead>
                <TableHead className='px-5 text-right'>Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleFeatures.map(spec => {
                const value = effectiveFeatures[spec.key]
                const isReadOnly = autoDerive && spec.isDerived

                return (
                  <TableRow key={spec.key}>
                    <TableCell className='px-5 py-3.5'>
                      <div className='flex items-center gap-1.5'>
                        <span className='text-sm font-medium text-white'>
                          {spec.label}
                        </span>
                        {spec.unit && (
                          <span className='font-mono-tech text-[11px] text-muted-foreground'>
                            ({spec.unit})
                          </span>
                        )}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type='button'
                              className='inline-flex cursor-help text-muted-foreground/70 hover:text-white'
                              aria-label={`Información de ${spec.label}`}
                            >
                              <HelpCircle className='size-3.5' />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side='right'>
                            <p className='font-mono-tech text-[11px] text-[#a5b4fc]'>
                              {spec.key}
                              {spec.formula ? ` = ${spec.formula}` : ''}
                            </p>
                            <p className='mt-1 text-xs leading-snug text-[#c5c9d4]'>
                              {spec.description}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <code className='font-mono-tech mt-0.5 block text-[11px] text-muted-foreground/80'>
                        {spec.key}
                      </code>
                    </TableCell>

                    <TableCell className='hidden py-3.5 sm:table-cell'>
                      <div className='flex flex-wrap gap-1.5'>
                        {spec.models.map(modelId => {
                          const model = MODEL_MAP[modelId]
                          const active = selectedModels.includes(modelId)

                          return (
                            <span
                              key={modelId}
                              className={`font-mono-tech rounded-[5px] border px-1.5 py-0.5 text-[10px] leading-none ${
                                active ? 'opacity-100' : 'opacity-30'
                              }`}
                              style={{
                                color: model.accent,
                                borderColor: `${model.accent}45`,
                                backgroundColor: `${model.accent}12`
                              }}
                            >
                              {model.shortName}
                            </span>
                          )
                        })}
                      </div>
                    </TableCell>

                    <TableCell className='px-5 py-3.5 text-right'>
                      {spec.type === 'select' ? (
                        <Select
                          value={String(value ?? 'LIMA')}
                          onValueChange={next => {
                            if (autoDerive) onUpdateRaw('departamento', next)
                            else onUpdateDirectFeature(spec.key, next)
                          }}
                        >
                          <SelectTrigger className='ml-auto h-9 w-[160px]'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PERU_DEPARTMENTS.map(dept => (
                              <SelectItem key={dept} value={dept}>
                                {dept}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : spec.type === 'binary' ? (
                        <div className='flex items-center justify-end gap-2.5'>
                          <span className='font-mono-tech text-xs text-muted-foreground'>
                            {Number(value) === 1 ? 'Sí' : 'No'}
                          </span>
                          <Switch
                            checked={Number(value) === 1}
                            disabled={isReadOnly}
                            onCheckedChange={checked => {
                              const num = checked ? 1 : 0

                              if (autoDerive && spec.key in rawInput) {
                                onUpdateRaw(
                                  spec.key as keyof RawDistrictInput,
                                  num as never
                                )
                              } else {
                                onUpdateDirectFeature(spec.key, num)
                              }
                            }}
                          />
                        </div>
                      ) : (
                        <Input
                          type='number'
                          step={spec.step ?? '0.0001'}
                          min={spec.min}
                          max={spec.max}
                          value={value ?? 0}
                          readOnly={isReadOnly}
                          onChange={e => {
                            const num = Number(e.target.value)

                            if (autoDerive && spec.key in rawInput) {
                              onUpdateRaw(
                                spec.key as keyof RawDistrictInput,
                                num as never
                              )
                            } else {
                              onUpdateDirectFeature(spec.key, num)
                            }
                          }}
                          className={`ml-auto h-9 w-[148px] text-right ${
                            isReadOnly
                              ? 'border-dashed border-white/10 bg-[#050508]/60 text-[#a5b4fc]'
                              : ''
                          }`}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        {validationErrors.length > 0 && (
          <div className='border-t border-rose-500/30 bg-rose-500/10 px-5 py-3.5 text-xs text-rose-200'>
            <div className='flex items-center gap-2 font-medium'>
              <AlertCircle className='size-4 text-rose-400' />
              <span>Revisa los siguientes campos:</span>
            </div>
            <ul className='mt-1.5 list-disc space-y-0.5 pl-5 text-xs'>
              {validationErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <Separator />

        <div className='flex flex-wrap items-center justify-between gap-3 bg-[#08090f] px-5 py-4'>
          <div className='flex items-center gap-2'>
            <Button type='button' variant='ghost' size='sm' onClick={onReset}>
              <RotateCcw className='size-3.5' />
              Restablecer
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={onOpenEndpoint}
            >
              <Settings2 className='size-3.5' />
              Conexión API
            </Button>
          </div>

          <Button
            type='button'
            variant='pixel'
            size='lg'
            onClick={onRunInference}
            disabled={isRunning || selectedModels.length === 0}
            className='min-w-[205px]'
          >
            {isRunning ? (
              <>
                <Loader2 className='size-4 animate-spin' />
                Calculando...
              </>
            ) : (
              <>
                <Play className='size-4 fill-current' />
                Predecir descarga
              </>
            )}
          </Button>
        </div>
      </div>
    </section>
  )
}

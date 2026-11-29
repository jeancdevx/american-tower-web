import { ArrowDownRight, ArrowUpRight, RotateCcw } from 'lucide-react'
import * as React from 'react'

import RollingNumber from '@/components/RollingNumber'
import { Button } from '@/components/ui/button'

import type { InferenceResponse } from '@/helpers/inference.helpers'

import type { ModelId } from '@/constants/models.constants'
import { MODEL_MAP } from '@/constants/models.constants'

interface ResultsSectionProps {
  response: InferenceResponse
  distritoLabel: string
  departamento: string
  isSufficient: boolean
  onRerun: () => void
}

export default function ResultsSection({
  response,
  distritoLabel,
  departamento,
  isSufficient,
  onRerun
}: ResultsSectionProps) {
  const [animateBars, setAnimateBars] = React.useState(false)

  React.useEffect(() => {
    setAnimateBars(false)

    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setAnimateBars(true))
    })

    return () => cancelAnimationFrame(id)
  }, [response.inference_id])

  const predictions = response.predictions
  const avgPred =
    predictions.length > 0
      ? predictions.reduce((acc, item) => acc + item.pred_descarga_mbps, 0) /
        predictions.length
      : 0
  const validPriorities = predictions
    .map(item => item.indice_prioridad)
    .filter((v): v is number => v !== null && Number.isFinite(v))
  const avgPriority =
    validPriorities.length > 0
      ? validPriorities.reduce((acc, v) => acc + v, 0) / validPriorities.length
      : null
  const velOrigen = predictions[0]?.vel_origen_mbps ?? 0
  const avgDelta = avgPred - velOrigen
  const maxPred = Math.max(
    velOrigen,
    ...predictions.map(item => item.pred_descarga_mbps),
    40
  )
  const leaderId =
    predictions.length > 0
      ? [...predictions].sort(
          (a, b) => b.pred_descarga_mbps - a.pred_descarga_mbps
        )[0].modelo
      : null

  return (
    <section
      id='results-section'
      className='scroll-mt-10 space-y-6'
      aria-live='polite'
      aria-label='Resultados de predicción'
    >
      <div className='flex items-start gap-4'>
        <span className='step-index is-active'>04</span>
        <div className='space-y-1'>
          <h2 className='text-[clamp(1.2rem,3vw,1.45rem)] leading-[1.3] font-semibold tracking-[-0.025em] text-white'>
            Velocidad estimada para el próximo trimestre
          </h2>
          <p className='text-sm text-muted-foreground'>
            {distritoLabel}, {departamento} · Horizonte{' '}
            {predictions[0]?.year_objetivo ?? 2026}-T
            {predictions[0]?.quarter_objetivo ?? 2} ·{' '}
            <span className='font-mono-tech text-xs text-white/75'>
              {(response.latencyMs / 1000).toFixed(2)}s
            </span>
          </p>
        </div>
      </div>

      {/* Individual Model Result Rows */}
      <div className='flex flex-col gap-3'>
        {predictions.map(pred => {
          const meta = MODEL_MAP[pred.modelo as ModelId]
          const accent = meta?.accent ?? '#a78bfa'
          const delta = pred.pred_descarga_mbps - pred.vel_origen_mbps
          const pctWidth = Math.min(
            100,
            Math.max(4, (pred.pred_descarga_mbps / maxPred) * 100)
          )
          const isLeader = pred.modelo === leaderId && predictions.length > 1

          return (
            <div
              key={pred.modelo}
              className={`accent-row flex flex-col gap-3.5 px-5 py-4.5 ${
                isLeader ? 'is-selected' : ''
              }`}
              style={{ '--row-accent': accent } as React.CSSProperties}
            >
              <div className='flex flex-wrap items-center justify-between gap-4'>
                <div className='flex min-w-0 items-center gap-3.5'>
                  <span
                    className='flex size-[42px] shrink-0 items-center justify-center rounded-[10px] border border-white/12 bg-[#0d0e15] font-pixel text-xs'
                    style={{ color: accent, borderColor: `${accent}48` }}
                  >
                    {meta?.shortName.slice(0, 3).toUpperCase() ?? 'ML'}
                  </span>
                  <div className='min-w-0 space-y-1'>
                    <div className='flex flex-wrap items-center gap-2.5'>
                      <span className='text-[0.98rem] font-semibold tracking-[-0.01em] text-white'>
                        {meta?.displayName ?? pred.modelo}
                      </span>
                      {isLeader && (
                        <span
                          className='rounded-[5px] border px-2.5 py-0.5 font-pixel text-[11px] tracking-[0.03em] text-white'
                          style={{
                            borderColor: `${accent}aa`,
                            backgroundColor: `${accent}24`
                          }}
                        >
                          Mayor estimación
                        </span>
                      )}
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      {isSufficient && pred.indice_prioridad !== null
                        ? `Índice de prioridad: ${pred.indice_prioridad.toFixed(1)} / 100`
                        : 'Muestra insuficiente para índice territorial'}
                    </p>
                  </div>
                </div>

                <div className='stats-reveal flex flex-col items-end'>
                  <div className='flex items-baseline gap-1.5'>
                    <RollingNumber
                      value={pred.pred_descarga_mbps.toFixed(1)}
                      className='font-pixel text-[1.55rem] leading-none text-white'
                    />
                    <span className='font-mono-tech text-xs text-muted-foreground'>
                      Mbps
                    </span>
                  </div>
                  <span
                    className={`font-mono-tech mt-1 inline-flex items-center gap-0.5 text-xs tabular-nums ${
                      delta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {delta >= 0 ? (
                      <ArrowUpRight className='size-3.5' />
                    ) : (
                      <ArrowDownRight className='size-3.5' />
                    )}
                    {delta >= 0 ? '+' : ''}
                    {delta.toFixed(1)} Mbps frente a actual
                  </span>
                </div>
              </div>

              <div className='dither-track' aria-hidden='true'>
                <div
                  className='dither-bar'
                  style={{
                    width: animateBars ? `${pctWidth.toFixed(1)}%` : '0%'
                  }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Consensus Summary Banner */}
      <div key={response.inference_id} className='results-banner'>
        <div className='results-dither' aria-hidden='true' />
        <div className='flex flex-col items-center justify-between gap-6 px-6 py-7 sm:flex-row sm:px-8'>
          <div className='space-y-1.5 text-center sm:text-left'>
            <p className='font-mono-tech text-xs text-muted-foreground'>
              Promedio entre {predictions.length}{' '}
              {predictions.length === 1 ? 'modelo' : 'modelos'} · ID{' '}
              {response.inference_id}
            </p>
            <div className='flex flex-wrap items-baseline justify-center gap-2.5 sm:justify-start'>
              <RollingNumber
                value={avgPred.toFixed(1)}
                className='hero-gradient font-pixel text-[clamp(1.75rem,4vw,2.35rem)] leading-none'
              />
              <span className='font-pixel text-sm text-white/80'>Mbps</span>
              <span
                className={`font-mono-tech text-xs ${
                  avgDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({avgDelta >= 0 ? '+' : ''}
                {avgDelta.toFixed(1)} Mbps)
              </span>
            </div>
            {isSufficient && avgPriority !== null && (
              <p className='text-xs text-muted-foreground'>
                Prioridad territorial promedio:{' '}
                <span className='font-mono-tech text-white'>
                  {avgPriority.toFixed(1)} / 100
                </span>
              </p>
            )}
          </div>

          <Button type='button' variant='pixel' size='lg' onClick={onRerun}>
            <RotateCcw className='size-4' />
            Recalcular
          </Button>
        </div>
      </div>
    </section>
  )
}

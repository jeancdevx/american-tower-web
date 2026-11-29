import { Check } from 'lucide-react'
import * as React from 'react'

import type { ModelId } from '@/constants/models.constants'
import { MODELS } from '@/constants/models.constants'

interface ModelSelectorProps {
  selectedModels: readonly ModelId[]
  onToggleModel: (modelId: ModelId) => void
}

export default function ModelSelector({
  selectedModels,
  onToggleModel
}: ModelSelectorProps) {
  return (
    <section className='space-y-6'>
      <div className='flex items-start gap-4'>
        <span className='step-index is-active'>02</span>
        <h2 className='text-[clamp(1.2rem,3vw,1.45rem)] leading-[1.3] font-semibold tracking-[-0.025em] text-white'>
          ¿Qué modelos deseas comparar?
        </h2>
      </div>

      <div className='flex flex-col gap-3'>
        {MODELS.map(model => {
          const isSelected = selectedModels.includes(model.id)

          return (
            <button
              key={model.id}
              type='button'
              onClick={() => onToggleModel(model.id)}
              aria-pressed={isSelected}
              aria-label={`Seleccionar modelo ${model.displayName}`}
              className={`accent-row flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left ${
                isSelected ? 'is-selected' : 'opacity-70'
              }`}
              style={{ '--row-accent': model.accent } as React.CSSProperties}
            >
              <div className='flex min-w-0 items-center gap-3.5'>
                <span
                  className='flex size-[42px] shrink-0 items-center justify-center rounded-[10px] border border-white/12 bg-[#0d0e15] font-pixel text-xs'
                  style={{
                    color: model.accent,
                    borderColor: isSelected ? `${model.accent}60` : undefined
                  }}
                >
                  {model.shortName.slice(0, 3).toUpperCase()}
                </span>

                <div className='min-w-0 space-y-1'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <span className='text-[0.98rem] font-semibold tracking-[-0.01em] text-white'>
                      {model.displayName}
                    </span>
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {model.subtitle}
                  </p>
                </div>
              </div>

              <div className='flex shrink-0 items-center gap-3'>
                <span className='font-mono-tech hidden text-xs text-muted-foreground sm:inline'>
                  {model.requiredFeatures.length} variables
                </span>
                <span
                  className='flex size-6 items-center justify-center rounded-[6px] border transition-colors'
                  style={{
                    borderColor: isSelected
                      ? model.accent
                      : 'rgba(255,255,255,0.18)',
                    backgroundColor: isSelected
                      ? `${model.accent}24`
                      : 'transparent',
                    color: isSelected ? '#ffffff' : 'transparent'
                  }}
                  aria-hidden='true'
                >
                  <Check className='size-3.5 stroke-[2.6]' />
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

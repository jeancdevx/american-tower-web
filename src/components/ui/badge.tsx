import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '@/helpers/utils'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-[6px] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-white/10 bg-white/[0.05] text-[#c5c9d4]',
        outline: 'border-white/15 bg-transparent text-[#c5c9d4]',
        pixel:
          'border-white/25 bg-white/[0.06] font-pixel tracking-[0.03em] text-white',
        success: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300',
        warning: 'border-amber-400/30 bg-amber-500/10 text-amber-300'
      }
    },
    defaultVariants: {
      variant: 'secondary'
    }
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot='badge'
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }

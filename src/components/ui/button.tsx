import { Slot } from '@radix-ui/react-slot'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '@/helpers/utils'

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[0_6px_24px_rgba(255,255,255,0.14)] hover:-translate-y-[1px] hover:bg-[#e9ecf5] active:translate-y-0',
        pixel:
          'rounded-[3px] border border-white bg-white font-pixel tracking-[0.02em] text-[#050508] shadow-[0_6px_24px_rgba(255,255,255,0.16)] hover:-translate-y-[1px] hover:bg-[#e9ecf5] hover:shadow-[0_10px_28px_rgba(167,139,250,0.28)] active:translate-y-[1px]',
        destructive: 'bg-destructive text-white hover:bg-destructive/90',
        outline:
          'border border-white/15 bg-white/[0.03] text-[#f5f6f8] hover:border-white/35 hover:bg-white/[0.08]',
        secondary:
          'border border-white/10 bg-secondary text-secondary-foreground hover:bg-[#171a24] hover:text-white',
        ghost: 'text-[#c5c9d4] hover:bg-white/[0.07] hover:text-white',
        link: 'text-[#a78bfa] underline-offset-4 hover:underline'
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 px-6 text-sm',
        icon: 'size-9'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      data-slot='button'
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }

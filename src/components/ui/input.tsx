import * as React from 'react'

import { cn } from '@/helpers/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot='input'
      className={cn(
        'font-mono-tech flex h-8 w-full min-w-0 rounded-md border border-white/12 bg-[#07080d] px-2.5 py-1 text-xs text-white shadow-xs transition-[color,box-shadow,border-color] outline-none placeholder:text-muted-foreground/70 hover:border-white/25 focus-visible:border-[#a78bfa] focus-visible:ring-2 focus-visible:ring-[#a78bfa]/25 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  )
}

export { Input }

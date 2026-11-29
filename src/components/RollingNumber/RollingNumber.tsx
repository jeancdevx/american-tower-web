import * as React from 'react'

import { cn } from '@/helpers/utils'

interface RollingNumberProps {
  value: string
  className?: string
}

export default function RollingNumber({
  value,
  className
}: RollingNumberProps) {
  const prevRef = React.useRef<string>(value)
  const [prevValue, setPrevValue] = React.useState<string>(value)
  const [animKey, setAnimKey] = React.useState(0)

  React.useEffect(() => {
    if (prevRef.current !== value) {
      setPrevValue(prevRef.current)
      prevRef.current = value
      setAnimKey(key => key + 1)
    }
  }, [value])

  const maxLen = Math.max(prevValue.length, value.length)
  const paddedPrev = prevValue.padStart(maxLen, ' ')
  const paddedCurr = value.padStart(maxLen, ' ')

  return (
    <span className={cn('inline-flex items-center tabular-nums', className)}>
      {Array.from({ length: maxLen }, (_, idx) => {
        const oldChar = paddedPrev[idx]
        const newChar = paddedCurr[idx]

        if (newChar === ' ') return null

        const changed = animKey > 0 && oldChar !== newChar && oldChar !== ' '

        return (
          <span key={`${idx}-${animKey}`} className='digit-slot'>
            {changed && (
              <span className='digit-char is-old' aria-hidden='true'>
                {oldChar}
              </span>
            )}
            <span className={cn('digit-char', changed && 'is-new')}>
              {newChar}
            </span>
          </span>
        )
      })}
    </span>
  )
}

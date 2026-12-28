import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { useIsWide } from '../useIsDesktop.ts'

type Props = {
  as?: 'div' | 'li'
  className?: string
  children: ReactNode
}

const CLOSED = { height: 0, opacity: 0 }

export function Collapse({ as = 'div', className, children }: Props) {
  const isWide = useIsWide()
  const isStill = useReducedMotion() || !isWide
  const duration = isStill ? 0 : 0.22
  const Tag = as === 'li' ? motion.li : motion.div
  return (
    <Tag
      layout={isWide ? 'position' : false}
      initial={CLOSED}
      animate={{ height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } }}
      exit={{ ...CLOSED, overflow: 'hidden', pointerEvents: 'none' }}
      transition={{ duration, ease: 'easeOut' }}
      style={{ overflow: 'hidden' }}
    >
      <div className={className}>{children}</div>
    </Tag>
  )
}

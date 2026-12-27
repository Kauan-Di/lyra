import type { ReactNode } from 'react'

type Props = {
  title: string
  subtitle?: ReactNode
  children?: ReactNode
}

export function PageHeader({ title, subtitle, children }: Props) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex-1 basis-40">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground first-letter:uppercase">{subtitle}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  )
}

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function WeightCalendarSkeleton() {
  return (
    <Card role="status" aria-label="Carregando os pesos" className="late-skeleton gap-3 px-3">
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-14 lg:h-64" />
      <Skeleton className="h-7 lg:hidden" />
    </Card>
  )
}

export function WeightHistorySkeleton() {
  return (
    <div aria-hidden className="late-skeleton">
      <Skeleton className="h-12.5 rounded-lg" />
    </div>
  )
}

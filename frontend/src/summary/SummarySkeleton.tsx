import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MacroCardSkeleton } from '../diary/MacroCardSkeleton.tsx'

export function SummarySkeleton() {
  return (
    <div role="status" aria-label="Carregando o resumo" className="late-skeleton grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Skeleton className="h-5 w-40 lg:col-span-2" />
      <MacroCardSkeleton />
      <Card className="gap-4 px-5 lg:order-last lg:col-span-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-52 lg:h-72" />
      </Card>
      <MacroCardSkeleton />
    </div>
  )
}

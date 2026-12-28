import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function PlansSkeleton({ isWide }: { isWide: boolean }) {
  return (
    <div role="status" aria-label="Carregando os planos" className="late-skeleton flex flex-col gap-3">
      {[0, 1].map((plan) => (
        <Card key={plan} className="gap-4 px-4">
          <Skeleton className="h-6 w-44" />
          {!isWide && <Skeleton className="h-18 w-full" />}
        </Card>
      ))}
    </div>
  )
}

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { MacroCardSkeleton } from './MacroCardSkeleton.tsx'

export function DaySkeleton({ label, withSummary }: { label: string; withSummary: boolean }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      {withSummary && <MacroCardSkeleton />}
      {[0, 1].map((meal) => (
        <Card key={meal} className="gap-4 px-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </Card>
      ))}
    </div>
  )
}

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function DaySkeleton({ label, withSummary }: { label: string; withSummary: boolean }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-4">
      {withSummary && (
        <Card className="gap-5 px-5">
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-2 w-full" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        </Card>
      )}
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

import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function MacroCardSkeleton() {
  return (
    <Card className="gap-5 px-5">
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-2 w-full" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-23" />
        <Skeleton className="h-23" />
        <Skeleton className="h-23" />
      </div>
    </Card>
  )
}

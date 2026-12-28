import { Skeleton } from '@/components/ui/skeleton'
import { DaySkeleton } from './diary/DaySkeleton.tsx'
import { BottomNav } from './Navigation.tsx'
import type { Tab } from './useHashTab.ts'

export function LoadingShell({ tab, isDayPageOpen }: { tab: Tab; isDayPageOpen: boolean }) {
  const isToday = tab === 'hoje'

  return (
    <div className="min-h-dvh pb-28">
      {!isDayPageOpen && <BottomNav tab={tab} />}
      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
        <Skeleton className="h-13 w-52" />
        {isToday && <Skeleton className="h-22 rounded-xl" />}
        <DaySkeleton label="Carregando a sessão" withSummary={isToday} />
      </main>
    </div>
  )
}

import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { PROFESSIONAL_PAGE, profileHash } from '../session/profileRoutes.ts'
import { shiftDay, todayIso } from '../diary/dates.ts'
import { periodOf, type Period } from '../summary/periods.ts'
import { ENTER_CLASS, useDirection } from '../useDirection.ts'
import { useHashDetail, useHashSubpage } from '../useHashTab.ts'
import { ClientList } from './ClientList.tsx'
import { ClientPlansPage } from './ClientPlansPage.tsx'
import { InvitePanel } from './InvitePanel.tsx'
import type { Professional } from './professionalApi.ts'

export function ClientsPage({ professional }: { professional: Professional | null }) {
  const clientId = useHashSubpage()
  const planId = useHashDetail()
  const direction = useDirection([clientId, planId].filter(Boolean).length)
  const [picked, setPicked] = useState<{ clientId: string; week: Period } | null>(null)
  const week = picked?.clientId === clientId ? picked.week : periodOf('week', shiftDay(todayIso(), -1))

  return (
    <div key={`${clientId}/${planId}`} className={direction ? ENTER_CLASS[direction] : undefined}>
      {professional && clientId ? (
        <ClientPlansPage clientId={clientId} week={week} onWeekChange={(chosen) => setPicked({ clientId, week: chosen })} />
      ) : (
        <Clients professional={professional} />
      )}
    </div>
  )
}

function Clients({ professional }: { professional: Professional | null }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 lg:max-w-6xl">
      <PageHeader title="Pacientes" subtitle="Quem aceitou o seu convite." />
      {professional ? (
        <>
          <InvitePanel />
          <ClientList />
        </>
      ) : (
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>Modo profissional desativado</EmptyTitle>
            <EmptyDescription>Ative o modo profissional para usar o Consultório.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <a href={profileHash(PROFESSIONAL_PAGE)}>Ativar</a>
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}

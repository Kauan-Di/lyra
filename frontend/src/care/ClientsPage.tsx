import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { PROFESSIONAL_PAGE, profileHash } from '../session/profileRoutes.ts'
import { useHashSubpage } from '../useHashTab.ts'
import { ClientList } from './ClientList.tsx'
import { ClientPlansPage } from './ClientPlansPage.tsx'
import { InvitePanel } from './InvitePanel.tsx'
import type { Professional } from './professionalApi.ts'

export function ClientsPage({ professional }: { professional: Professional | null }) {
  const clientId = useHashSubpage()

  if (professional && clientId) return <ClientPlansPage key={clientId} clientId={clientId} />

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

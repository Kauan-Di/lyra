import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { PROFESSIONAL_PAGE, profileHash } from '../session/profileRoutes.ts'
import type { Professional } from './professionalApi.ts'

export function ClientsPage({ professional }: { professional: Professional | null }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 lg:max-w-6xl">
      <PageHeader title="Pacientes" subtitle="Quem aceitou o seu convite." />
      <Empty className="rounded-xl border bg-card">
        <EmptyHeader>
          <EmptyTitle>{professional ? 'Nenhum paciente ainda' : 'Modo profissional desativado'}</EmptyTitle>
          <EmptyDescription>
            {professional ? 'O convite por link chega na próxima etapa.' : 'Ative o modo profissional para usar o Consultório.'}
          </EmptyDescription>
        </EmptyHeader>
        {!professional && (
          <EmptyContent>
            <Button asChild>
              <a href={profileHash(PROFESSIONAL_PAGE)}>Ativar</a>
            </Button>
          </EmptyContent>
        )}
      </Empty>
    </div>
  )
}

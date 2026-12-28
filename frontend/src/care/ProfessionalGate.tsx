import type { ReactNode } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { Professional } from './professionalApi.ts'
import type { ProfessionalState } from './useProfessional.ts'

type Props = {
  state: ProfessionalState
  children: (professional: Professional | null) => ReactNode
}

export function ProfessionalGate({ state: { resource, reload }, children }: Props) {
  if (resource.status === 'success') return children(resource.data)
  if (resource.status === 'error') {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        <ErrorAlert title="Não foi possível carregar o perfil profissional">{resource.message}</ErrorAlert>
        <Button variant="outline" onClick={reload}>
          Tentar de novo
        </Button>
      </div>
    )
  }
  return <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o perfil profissional" />
}

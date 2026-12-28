import type { ReactNode } from 'react'
import { ResourceGate } from '@/components/ResourceGate'
import type { Professional } from './professionalApi.ts'
import type { ProfessionalState } from './useProfessional.ts'

type Props = {
  state: ProfessionalState
  children: (professional: Professional | null) => ReactNode
}

export function ProfessionalGate({ state: { resource, reload }, children }: Props) {
  return (
    <ResourceGate
      resource={resource}
      reload={reload}
      loadingLabel="Carregando o perfil profissional"
      errorTitle="Não foi possível carregar o perfil profissional"
    >
      {children}
    </ResourceGate>
  )
}

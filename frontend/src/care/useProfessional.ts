import { useAsyncResource, type Resource } from '../useAsyncResource.ts'
import { fetchProfessional, type Professional } from './professionalApi.ts'

export type ProfessionalState = {
  resource: Resource<Professional | null>
  reload: () => void
  change: (professional: Professional | null) => void
}

export function useProfessional(isSignedIn: boolean): ProfessionalState {
  const { resource, reload, update } = useAsyncResource(isSignedIn ? 'professional' : null, fetchProfessional)
  return { resource, reload, change: (professional) => update(() => professional) }
}

export function professionalOf({ resource }: ProfessionalState): Professional | null {
  return resource.status === 'success' ? resource.data : null
}

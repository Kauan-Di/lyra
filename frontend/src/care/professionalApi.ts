import { ensureOk, readJson, send } from '../http.ts'

export type Professional = { crn: string; crnRegion: number }

type ProfessionalAnswer = { profile: Professional | null }

const PATH = '/api/me/professional'

export async function fetchProfessional(signal: AbortSignal): Promise<Professional | null> {
  const response = await send(PATH, { signal })
  return (await readJson<ProfessionalAnswer>(response)).profile ?? null
}

export async function saveProfessional(professional: Professional): Promise<Professional | null> {
  const response = await send(PATH, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(professional),
  })
  return (await readJson<ProfessionalAnswer>(response)).profile
}

export async function deleteProfessional(): Promise<void> {
  const response = await send(PATH, { method: 'DELETE' })
  await ensureOk(response)
}

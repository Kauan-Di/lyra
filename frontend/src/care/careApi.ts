import type { DiaryEntry, DiarySummary } from '../diary/diaryApi.ts'
import { ApiError, ensureOk, readJson, send } from '../http.ts'
import type { Weight } from '../weight/weightApi.ts'

export type Invite = { code: string; expiresAt: string }
export type InviteNutritionist = { name: string; crn: string; crnRegion: number }
export type Client = { linkId: string; clientId: string; name: string; since: string }
export type ClientFollowUp = { clientId: string; plannedItems: number; followedItems: number; lastLoggedDate: string | null }
export type Nutritionist = InviteNutritionist & { linkId: string; since: string }

export type FollowUp = {
  since: string
  summary: DiarySummary
  plannedItems: number
  followedItems: number
  changedItems: number
  changes: DiaryEntry[]
  chosenOptions: ChosenOption[]
}

export type ChosenOption = { date: string; mealName: string; optionName: string }

export const COMPUTER_ONLY_PLAN = 'Para criar ou editar o plano, use o computador.'
const CLOSED_INVITE = 'Este convite não existe, expirou ou já foi usado. Peça um novo ao seu nutricionista.'
const ALREADY_LINKED = 'Você já tem um nutricionista. Encerre esse vínculo em Perfil antes de aceitar outro.'

function postCode(path: string, code: string, signal?: AbortSignal): Promise<Response> {
  return send(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }), signal })
}

export async function createInvite(): Promise<Invite> {
  return readJson<Invite>(await send('/api/care/invites', { method: 'POST' }))
}

export async function viewInvite(code: string, signal: AbortSignal): Promise<InviteNutritionist> {
  const response = await postCode('/api/care/invites/lookup', code, signal)
  if (response.status === 404) throw new ApiError(CLOSED_INVITE, 404)
  return readJson<InviteNutritionist>(response)
}

export async function acceptInvite(code: string): Promise<void> {
  const response = await postCode('/api/care/invites/accept', code)
  if (response.status === 404) throw new ApiError(CLOSED_INVITE, 404)
  if (response.status === 400) throw new ApiError(ALREADY_LINKED, 400)
  await ensureOk(response)
}

export async function fetchClients(signal: AbortSignal): Promise<Client[]> {
  return readJson<Client[]>(await send('/api/care/clients', { signal }))
}

export async function fetchClientFollowUps(signal: AbortSignal): Promise<ClientFollowUp[]> {
  return readJson<ClientFollowUp[]>(await send('/api/care/clients/diary', { signal }))
}

export async function fetchNutritionist(signal: AbortSignal): Promise<Nutritionist | null> {
  const response = await send('/api/care/nutritionist', { signal })
  return (await readJson<{ nutritionist: Nutritionist | null }>(response)).nutritionist
}

export async function endLink(linkId: string): Promise<void> {
  await ensureOk(await send(`/api/care/links/${linkId}`, { method: 'DELETE' }))
}

export async function fetchFollowUp(clientId: string, from: string, to: string, signal: AbortSignal): Promise<FollowUp> {
  return readJson<FollowUp>(await send(`/api/care/clients/${clientId}/diary?from=${from}&to=${to}`, { signal }))
}

export async function fetchClientWeights(clientId: string, signal: AbortSignal): Promise<Weight[]> {
  return readJson<Weight[]>(await send(`/api/care/clients/${clientId}/weights`, { signal }))
}

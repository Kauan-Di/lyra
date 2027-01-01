import { downloadFile, ensureOk, readJson, send } from '../http.ts'
import type { Measure, Nutrients, Quantity } from '../foods/foodApi.ts'

export type Targets = {
  kcal: number
  protein: number
  carbohydrate: number
  fat: number
}

export type PlanSummary = {
  id: string
  name: string
  active: boolean
  managed: boolean
}

export type PlanAlternative = {
  foodId: string
  foodName: string
  quantity: Quantity
  measure?: Measure | null
  referenceAmount?: Quantity
  nutrients?: Nutrients
}

export type PlanItem = PlanAlternative & {
  alternatives: PlanAlternative[]
}

export type PlanMeal = {
  name: string
  time: string | null
  items: PlanItem[]
  notes?: string | null
  optionName?: string | null
  otherOptions?: PlanOption[]
}

export type PlanOption = {
  name: string
  items: PlanItem[]
}

type RequestFood = { foodId: string; quantity: Quantity; measure: Measure | null }

export type RequestItem = RequestFood & { alternatives: RequestFood[] }

export type Plan = PlanSummary & {
  startsOn: string | null
  endsOn: string | null
  targets: Targets
  meals: PlanMeal[]
}

export type PlanRequest = {
  name: string
  startsOn: string | null
  endsOn: string | null
  targets: Targets
  meals: {
    name: string
    time: string | null
    notes: string | null
    items: RequestItem[]
    optionName: string | null
    otherOptions: { name: string; items: RequestItem[] }[]
  }[]
}

const OWN_PLANS = '/api/plans'

export function plansPath(clientId?: string): string {
  return clientId ? `/api/care/clients/${clientId}/plans` : OWN_PLANS
}

export async function fetchPlans(signal: AbortSignal, path = OWN_PLANS): Promise<PlanSummary[]> {
  const response = await send(path, { signal })
  return readJson<PlanSummary[]>(response)
}

export async function fetchPlan(id: string, signal: AbortSignal, path = OWN_PLANS): Promise<Plan> {
  const response = await send(`${path}/${id}`, { signal })
  return readJson<Plan>(response)
}

export async function createPlan(request: PlanRequest, path = OWN_PLANS): Promise<Plan> {
  const response = await send(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  return readJson<Plan>(response)
}

export async function replacePlan(id: string, request: PlanRequest, path = OWN_PLANS): Promise<Plan> {
  const response = await send(`${path}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  })
  return readJson<Plan>(response)
}

export async function activatePlan(id: string, path = OWN_PLANS): Promise<Plan> {
  const response = await send(`${path}/${id}/activation`, { method: 'POST' })
  return readJson<Plan>(response)
}

export async function deletePlan(id: string, path = OWN_PLANS): Promise<void> {
  const response = await send(`${path}/${id}`, { method: 'DELETE' })
  await ensureOk(response)
}

export function planFileName(name: string): string {
  const safeName = name.replace(/[\\/:*?"<>|]+/g, '-').replace(/^[\s-]+|[\s-]+$/g, '')
  return `${safeName || 'plano'}.json`
}

export async function downloadPlanFile(plan: PlanSummary): Promise<void> {
  await downloadFile(`/api/plans/${plan.id}/export`, planFileName(plan.name))
}

export function parsePlanFile(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('O texto não é um arquivo de plano válido. Cole o JSON completo, do primeiro { ao último }.')
  }
}

export async function importPlan(file: unknown): Promise<Plan> {
  const response = await send('/api/plans/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(file),
  })
  return readJson<Plan>(response)
}

import { useState } from 'react'
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { ResourceGate } from '@/components/ResourceGate'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { PlanDetails } from '../plans/PlanDetails.tsx'
import { PlanEditor } from '../plans/PlanEditor.tsx'
import { activatePlan, deletePlan, fetchPlans, plansPath, type PlanSummary } from '../plans/planApi.ts'
import type { PlanTarget } from '../plans/planDraft.ts'
import type { Period } from '../summary/periods.ts'
import { forgetResource, reloadAllResources, useAsyncResource } from '../useAsyncResource.ts'
import { useHashDetail } from '../useHashTab.ts'
import { useSubmit } from '../useSubmit.ts'
import { fetchClients } from './careApi.ts'
import { ClientWeek } from './ClientWeek.tsx'
import { ClientWeights } from './ClientWeights.tsx'
import { ConfirmButton } from './ConfirmButton.tsx'

const OFFICE = '#consultorio'

type Props = {
  clientId: string
  week: Period
  onWeekChange: (week: Period) => void
}

export function ClientPlansPage({ clientId, week, onWeekChange }: Props) {
  const path = plansPath(clientId)
  const clients = useAsyncResource('care-clients', fetchClients)
  const plans = useAsyncResource(`client-plans:${clientId}`, (signal) => fetchPlans(signal, path))
  const [editing, setEditing] = useState<PlanTarget>({ kind: 'new' })
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const action = useSubmit()
  const openId = useHashDetail()
  const written = plans.resource.status === 'success' ? plans.resource.data : []
  const opened = written.find((plan) => plan.id === openId)
  const clientName =
    clients.resource.status === 'success' ? clients.resource.data.find((client) => client.clientId === clientId)?.name : undefined

  function edit(target: PlanTarget) {
    setEditing(target)
    setIsEditorOpen(true)
  }

  function run(change: () => Promise<unknown>) {
    void action.run(async () => {
      await change()
      reloadAllResources()
    })
  }

  function remove(planId: string) {
    void action.run(async () => {
      await deletePlan(planId, path)
      forgetResource(`client-plans:${clientId}`)
      forgetResource(`plan:${planId}`)
      window.location.replace(`${OFFICE}/${clientId}`)
    })
  }

  function showSaved() {
    setIsEditorOpen(false)
    reloadAllResources()
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 lg:max-w-6xl">
      {action.error && <ErrorAlert title="Não foi possível mudar o plano">{action.error}</ErrorAlert>}
      {clients.resource.status === 'error' && (
        <ErrorAlert title="Não foi possível carregar o nome do paciente">{clients.resource.message}</ErrorAlert>
      )}
      {opened ? (
        <PlanDetails plan={opened} path={path} backHref={`${OFFICE}/${clientId}`} backLabel={clientName ?? 'Paciente'}>
          {!opened.active && (
            <Button disabled={action.isRunning} onClick={() => run(() => activatePlan(opened.id, path))}>
              Ativar
            </Button>
          )}
          <Button variant="outline" onClick={() => edit({ kind: 'existing', planId: opened.id })}>
            Editar
          </Button>
          <ConfirmButton
            label="Excluir"
            title={`Excluir ${opened.name}?`}
            description="O plano sai da conta do paciente. Os dias que ele já registrou não mudam."
            confirmLabel="Excluir"
            isRunning={action.isRunning}
            onConfirm={() => remove(opened.id)}
          />
        </PlanDetails>
      ) : (
        <>
          <a href={OFFICE} className="flex items-center gap-1.5 self-start rounded-md text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden />
            Pacientes
          </a>
          <PageHeader title={clientName ?? 'Paciente'} />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
            <ClientWeek clientId={clientId} week={week} onWeekChange={onWeekChange} />
            <div className="flex flex-col gap-4">
              <section aria-label="Planos" className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="flex-1 text-base font-semibold">Planos</h2>
                  <Button onClick={() => edit({ kind: 'new' })}>
                    <Plus aria-hidden />
                    Novo plano
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">As mudanças valem a partir do próximo dia que o paciente abrir.</p>
                <ResourceGate
                  resource={plans.resource}
                  reload={plans.reload}
                  loadingLabel="Carregando os planos do paciente"
                  errorTitle="Não foi possível carregar os planos"
                  errorAction={
                    <Button asChild variant="outline">
                      <a href={OFFICE}>Voltar para os pacientes</a>
                    </Button>
                  }
                >
                  {(loaded) => <ClientPlanList clientId={clientId} plans={loaded} />}
                </ResourceGate>
              </section>
              <ClientWeights clientId={clientId} />
            </div>
          </div>
        </>
      )}
      <PlanEditor clientId={clientId} target={editing} isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onSaved={showSaved} />
    </div>
  )
}

function ClientPlanList({ clientId, plans }: { clientId: string; plans: PlanSummary[] }) {
  const activeFirst = [...plans].sort((a, b) => Number(b.active) - Number(a.active))

  if (plans.length === 0) {
    return (
      <Empty className="rounded-xl border bg-card">
        <EmptyHeader>
          <EmptyTitle>Nenhum plano seu ainda</EmptyTitle>
          <EmptyDescription>O primeiro que você criar já fica ativo para o paciente.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <>
      {!plans.some((plan) => plan.active) && (
        <p role="status" className="text-sm text-muted-foreground">
          O paciente não está usando um plano seu agora.
        </p>
      )}
      <ul aria-label="Planos do paciente" className="flex flex-col gap-3">
        {activeFirst.map((plan) => (
          <li key={plan.id}>
            <a href={`${OFFICE}/${clientId}/${plan.id}`} className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card className="flex-row items-center gap-3 px-4 hover:bg-muted">
                <span className="truncate text-base font-semibold">{plan.name}</span>
                {plan.active && <Badge>Ativo</Badge>}
                <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Card>
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}

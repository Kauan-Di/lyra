import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { PlanDetails } from '../plans/PlanDetails.tsx'
import { PlanEditor } from '../plans/PlanEditor.tsx'
import { activatePlan, deletePlan, fetchPlans, plansPath } from '../plans/planApi.ts'
import type { PlanTarget } from '../plans/planDraft.ts'
import type { Period } from '../summary/periods.ts'
import { forgetResource, reloadAllResources, useAsyncResource } from '../useAsyncResource.ts'
import { useHashDetail } from '../useHashTab.ts'
import { useSubmit } from '../useSubmit.ts'
import { fetchClients } from './careApi.ts'
import { ClientPlanMenu } from './ClientPlanMenu.tsx'
import { ClientWeek } from './ClientWeek.tsx'
import { ClientWeights } from './ClientWeights.tsx'
import { ConfirmButton } from './ConfirmButton.tsx'
import { formatSince } from './formatSince.ts'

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
  const client =
    clients.resource.status === 'success' ? clients.resource.data.find((client) => client.clientId === clientId) : undefined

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
        <PlanDetails plan={opened} path={path} backHref={`${OFFICE}/${clientId}`} backLabel={client?.name ?? 'Paciente'}>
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
          <PageHeader title={client?.name ?? 'Paciente'} subtitle={client && `Acompanhando desde ${formatSince(client.since)}`}>
            {plans.resource.status === 'success' && (
              <ClientPlanMenu plans={plans.resource.data} hrefOf={(planId) => `${OFFICE}/${clientId}/${planId}`} onEdit={edit} />
            )}
          </PageHeader>
          {plans.resource.status === 'error' && (
            <div className="flex flex-col gap-3">
              <ErrorAlert title="Não foi possível carregar os planos">{plans.resource.message}</ErrorAlert>
              <Button asChild variant="outline">
                <a href={OFFICE}>Voltar para os pacientes</a>
              </Button>
            </div>
          )}
          {plans.resource.status === 'success' && !written.some((plan) => plan.active) && (
            <p role="status" className="rounded-xl border bg-card px-5 py-3 text-sm">
              {written.length === 0
                ? 'Nenhum plano seu ainda. O primeiro que você criar já fica ativo para o paciente.'
                : 'O paciente não está usando um plano seu agora.'}
            </p>
          )}
          <ClientWeek clientId={clientId} week={week} onWeekChange={onWeekChange}>
            <ClientWeights clientId={clientId} />
          </ClientWeek>
        </>
      )}
      <PlanEditor clientId={clientId} target={editing} isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onSaved={showSaved} />
    </div>
  )
}

import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { ResourceGate } from '@/components/ResourceGate'
import { Button } from '@/components/ui/button'
import { shiftDay, todayIso } from '../diary/dates.ts'
import { PlanDetails } from '../plans/PlanDetails.tsx'
import { PlanEditor } from '../plans/PlanEditor.tsx'
import { activatePlan, deletePlan, fetchPlans, plansPath } from '../plans/planApi.ts'
import type { PlanTarget } from '../plans/planDraft.ts'
import { periodOf, type Period } from '../summary/periods.ts'
import { forgetResource, reloadAllResources, useAsyncResource } from '../useAsyncResource.ts'
import { useHashDetail } from '../useHashTab.ts'
import { useSubmit } from '../useSubmit.ts'
import { endLink, fetchClients } from './careApi.ts'
import { ClientPlanMenu } from './ClientPlanMenu.tsx'
import { ClientWeek } from './ClientWeek.tsx'
import { ClientWeights } from './ClientWeights.tsx'
import { ConfirmButton } from './ConfirmButton.tsx'
import { formatSince, sinceDay } from './formatSince.ts'

const OFFICE = '#consultorio'

type Props = {
  clientId: string
  pickedWeek: Period | null
  onWeekChange: (week: Period) => void
}

function firstShownWeek(since: string): Period {
  const yesterday = shiftDay(todayIso(), -1)
  return periodOf('week', yesterday < since ? since : yesterday)
}

export function ClientPlansPage({ clientId, pickedWeek, onWeekChange }: Props) {
  const path = plansPath(clientId)
  const clients = useAsyncResource('care-clients', fetchClients)
  const plans = useAsyncResource(`client-plans:${clientId}`, (signal) => fetchPlans(signal, path))
  const [editing, setEditing] = useState<PlanTarget>({ kind: 'new' })
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const action = useSubmit()
  const end = useSubmit()
  const openId = useHashDetail()
  const written = plans.resource.status === 'success' ? plans.resource.data : []
  const opened = written.find((plan) => plan.id === openId)
  const client =
    clients.resource.status === 'success' ? clients.resource.data.find((client) => client.clientId === clientId) : undefined
  const since = client && sinceDay(client.since)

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

  function endFollowing(linkId: string) {
    void end.run(async () => {
      await endLink(linkId)
      forgetResource('care-clients')
      window.location.replace(OFFICE)
    })
  }

  function showSaved() {
    setIsEditorOpen(false)
    reloadAllResources()
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 lg:max-w-6xl">
      {action.error && <ErrorAlert title="Não foi possível mudar o plano">{action.error}</ErrorAlert>}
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
            <ClientPlanMenu
              resource={plans.resource}
              reload={plans.reload}
              hrefOf={(planId) => `${OFFICE}/${clientId}/${planId}`}
              onEdit={edit}
            />
          </PageHeader>
          <ResourceGate
            resource={clients.resource}
            reload={clients.reload}
            loadingLabel="Carregando o paciente"
            errorTitle="Não foi possível carregar o paciente"
          >
            {() =>
              client && since ? (
                <>
                  <ClientWeek clientId={clientId} since={since} week={pickedWeek ?? firstShownWeek(since)} onWeekChange={onWeekChange}>
                    <ClientWeights clientId={clientId} />
                  </ClientWeek>
                  {end.error && <ErrorAlert title="Não foi possível encerrar o vínculo">{end.error}</ErrorAlert>}
                  <div className="flex justify-center">
                    <ConfirmButton
                      label="Encerrar vínculo"
                      title={`Encerrar o vínculo com ${client.name}?`}
                      description="Você deixa de acompanhar essa pessoa. Para voltar, será preciso um novo convite."
                      confirmLabel="Encerrar"
                      isRunning={end.isRunning}
                      onConfirm={() => endFollowing(client.linkId)}
                    />
                  </div>
                </>
              ) : (
                <p className="rounded-xl border bg-card px-5 py-3 text-sm">Você não acompanha essa pessoa.</p>
              )
            }
          </ResourceGate>
        </>
      )}
      <PlanEditor clientId={clientId} target={editing} isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onSaved={showSaved} />
    </div>
  )
}

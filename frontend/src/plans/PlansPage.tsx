import { useState } from 'react'
import { ChevronRight, Plus, Upload } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { reloadAllResources, useAsyncResource } from '../useAsyncResource.ts'
import { ENTER_CLASS, useDirection } from '../useDirection.ts'
import { useHashSubpage } from '../useHashTab.ts'
import { useIsWide } from '../useIsDesktop.ts'
import { useSubmit } from '../useSubmit.ts'
import { ImportPlanSheet } from './ImportPlanSheet.tsx'
import { OwnPlanButtons } from './OwnPlanButtons.tsx'
import { PlanActions, type PlanActionsProps } from './PlanActions.tsx'
import { PlanDetails } from './PlanDetails.tsx'
import { activatePlan, deletePlan, downloadPlanFile, fetchPlans, plansPath, type PlanSummary } from './planApi.ts'
import type { PlanTarget } from './planDraft.ts'
import { PlanEditor } from './PlanEditor.tsx'

export function PlansPage() {
  const { resource: plans, reload } = useAsyncResource('plans', (signal) => fetchPlans(signal))
  const [editing, setEditing] = useState<PlanTarget>({ kind: 'new' })
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const action = useSubmit()
  const download = useSubmit()
  const isWide = useIsWide()
  const sorted = plans.status === 'success' ? [...plans.data].sort((a, b) => Number(b.active) - Number(a.active)) : []
  const openId = useHashSubpage()
  const found = sorted.find((plan) => plan.id === openId)
  const opened = found && (isWide || found.managed) ? found : undefined
  const direction = useDirection(opened ? 1 : 0)

  function actionsOf(plan: PlanSummary): PlanActionsProps {
    return {
      plan,
      isBusy: action.isRunning,
      onEdit: () => edit({ kind: 'existing', planId: plan.id }),
      onDuplicate: () => edit({ kind: 'copy', planId: plan.id }),
      isDownloading: download.isRunning,
      onExport: () => void download.run(() => downloadPlanFile(plan)),
      onActivate: () => run(() => activatePlan(plan.id)),
      onDelete: () => run(() => deletePlan(plan.id)),
    }
  }

  function run(change: () => Promise<unknown>) {
    void action.run(async () => {
      await change()
      reload()
    })
  }

  function edit(target: PlanTarget) {
    setEditing(target)
    setIsEditorOpen(true)
  }

  function showSaved() {
    setIsEditorOpen(false)
    reloadAllResources()
  }

  function showImported() {
    setIsImportOpen(false)
    reload()
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 lg:max-w-6xl">
      <div key={opened?.id ?? 'list'} className={cn('flex flex-col gap-5', direction && ENTER_CLASS[direction])}>
        {!opened && (
          <PageHeader title="Plano" subtitle="O plano ativo preenche o seu diário todo dia.">
            <Button variant="outline" onClick={() => setIsImportOpen(true)}>
              <Upload aria-hidden />
              Importar
            </Button>
            <Button onClick={() => edit({ kind: 'new' })}>
              <Plus aria-hidden />
              Novo plano
            </Button>
          </PageHeader>
        )}
        {action.error && <ErrorAlert title="Não foi possível mudar o plano">{action.error}</ErrorAlert>}
        {download.error && <ErrorAlert title="Não foi possível exportar o plano">{download.error}</ErrorAlert>}
        {plans.status === 'loading' && <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando os planos" />}
        {plans.status === 'error' && (
          <div className="flex flex-col gap-3">
            <ErrorAlert title="Não foi possível carregar os planos">{plans.message}</ErrorAlert>
            <Button variant="outline" onClick={reload}>
              Tentar de novo
            </Button>
          </div>
        )}
        {plans.status === 'success' && plans.data.length === 0 && (
          <Empty className="rounded-xl border bg-card">
            <EmptyHeader>
              <EmptyTitle>Nenhum plano ainda</EmptyTitle>
              <EmptyDescription>Cadastre o plano da sua nutricionista: as metas do dia e o que comer em cada refeição.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => edit({ kind: 'new' })}>Criar meu plano</Button>
            </EmptyContent>
          </Empty>
        )}
        {!isWide && !opened && sorted.map((plan) => <PlanCard key={plan.id} {...actionsOf(plan)} />)}
        {isWide && !opened && sorted.length > 0 && <PlanList plans={sorted} />}
        {opened && (
          <PlanDetails key={opened.id} plan={opened} path={plansPath()} backHref="#plano" backLabel="Planos">
            <OwnPlanButtons {...actionsOf(opened)} />
          </PlanDetails>
        )}
      </div>
      <PlanEditor target={editing} isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onSaved={showSaved} />
      <ImportPlanSheet isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} onImported={showImported} />
    </div>
  )
}

function PlanCard(props: PlanActionsProps) {
  return (
    <Card className="gap-4 px-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="truncate text-base font-semibold">{props.plan.name}</h2>
        <span className="flex gap-2">
          {props.plan.managed && <Badge variant="secondary">Do nutricionista</Badge>}
          {props.plan.active && <Badge>Ativo</Badge>}
        </span>
      </div>
      <PlanActions {...props} />
    </Card>
  )
}

function PlanList({ plans }: { plans: PlanSummary[] }) {
  return (
    <ul aria-label="Planos" className="flex flex-col gap-3">
      {plans.map((plan) => (
        <li key={plan.id}>
          <a href={`#plano/${plan.id}`} className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Card className="flex-row items-center gap-3 px-4 hover:bg-muted">
              <span className="truncate text-base font-semibold">{plan.name}</span>
              {plan.managed && <Badge variant="secondary">Do nutricionista</Badge>}
              {plan.active && <Badge>Ativo</Badge>}
              <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Card>
          </a>
        </li>
      ))}
    </ul>
  )
}

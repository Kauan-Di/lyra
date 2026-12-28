import { ErrorAlert } from '@/components/ErrorAlert'
import { ResourceGate } from '@/components/ResourceGate'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { todayIso } from '../diary/dates.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { fetchClientFollowUps, fetchClients, type Client } from './careApi.ts'
import { groupByAttention, statusOf, type ClientStatus } from './clientAttention.ts'

export function ClientList() {
  const { resource: clients, reload } = useAsyncResource('care-clients', fetchClients)

  return (
    <ResourceGate
      resource={clients}
      reload={reload}
      loadingLabel="Carregando os pacientes"
      errorTitle="Não foi possível carregar os pacientes"
    >
      {(data) =>
        data.length === 0 ? (
          <Empty className="rounded-xl border bg-card">
            <EmptyHeader>
              <EmptyTitle>Nenhum paciente ainda</EmptyTitle>
              <EmptyDescription>Quando alguém aceitar o seu convite, aparece aqui.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <FollowedClients clients={data} />
        )
      }
    </ResourceGate>
  )
}

function FollowedClients({ clients }: { clients: Client[] }) {
  const { resource: followUps, reload } = useAsyncResource('care-follow-ups', fetchClientFollowUps)

  if (followUps.status === 'error') {
    return (
      <>
        <ErrorAlert title="Não foi possível carregar a adesão">{followUps.message}</ErrorAlert>
        <Button variant="outline" onClick={reload}>
          Tentar de novo
        </Button>
        <Card className="py-0">
          <ul aria-label="Pacientes" className="divide-y">
            {clients.map((client) => (
              <li key={client.linkId}>
                <ClientLink client={client} />
              </li>
            ))}
          </ul>
        </Card>
      </>
    )
  }
  if (followUps.status !== 'success') {
    return <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando a adesão dos pacientes" />
  }

  const today = todayIso()
  const { attention, onTrack } = groupByAttention(
    clients.map((client) => statusOf(client, followUps.data.find(({ clientId }) => clientId === client.clientId), today)),
  )

  return (
    <div className="flex flex-col gap-5">
      <ClientGroup title="Precisam de atenção" statuses={attention} />
      <ClientGroup title="Em dia" statuses={onTrack} />
      <p className="px-4 text-xs text-muted-foreground">
        A porcentagem é a adesão ao plano nos últimos 7 dias, sem contar hoje nem os dias sem nada marcado.
      </p>
    </div>
  )
}

function ClientGroup({ title, statuses }: { title: string; statuses: ClientStatus[] }) {
  if (statuses.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-4 text-sm font-semibold">{title}</h2>
      <Card className="py-0">
        <ul aria-label={title} className="divide-y">
          {statuses.map((status) => (
            <li key={status.client.linkId}>
              <ClientLink client={status.client} status={status} />
            </li>
          ))}
        </ul>
      </Card>
    </section>
  )
}

function ClientLink({ client, status }: { client: Client; status?: ClientStatus }) {
  return (
    <a
      href={`#consultorio/${client.clientId}`}
      className="flex items-center gap-3 px-4 py-3 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base font-semibold">{client.name}</span>
        {status && <span className={cn('text-sm', status.isIdle ? 'text-destructive' : 'text-muted-foreground')}>{status.lastLogged}</span>}
      </span>
      {status && <AdherenceLabel {...status} />}
    </a>
  )
}

function AdherenceLabel({ percent, isLow }: ClientStatus) {
  if (percent === null) return <span className="text-sm text-muted-foreground">Sem dados</span>
  return (
    <span className={cn('text-lg font-semibold tabular-nums', isLow && 'text-destructive')}>
      {percent}%<span className="sr-only"> de adesão</span>
    </span>
  )
}

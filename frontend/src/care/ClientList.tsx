import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { Spinner } from '@/components/ui/spinner'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { endLink, fetchClients } from './careApi.ts'
import { ConfirmButton } from './ConfirmButton.tsx'
import { formatSince } from './formatSince.ts'

export function ClientList() {
  const { resource: clients, reload } = useAsyncResource('care-clients', fetchClients)
  const end = useSubmit()

  function remove(linkId: string) {
    void end.run(async () => {
      await endLink(linkId)
      reload()
    })
  }

  if (clients.status === 'error') {
    return (
      <div className="flex flex-col gap-3">
        <ErrorAlert title="Não foi possível carregar os pacientes">{clients.message}</ErrorAlert>
        <Button variant="outline" onClick={reload}>
          Tentar de novo
        </Button>
      </div>
    )
  }
  if (clients.status !== 'success') {
    return <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando os pacientes" />
  }

  return (
    <>
      {end.error && <ErrorAlert title="Não foi possível encerrar o vínculo">{end.error}</ErrorAlert>}
      {clients.data.length === 0 ? (
        <Empty className="rounded-xl border bg-card">
          <EmptyHeader>
            <EmptyTitle>Nenhum paciente ainda</EmptyTitle>
            <EmptyDescription>Quando alguém aceitar o seu convite, aparece aqui.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="gap-0 divide-y py-0">
          <ul aria-label="Pacientes" className="divide-y">
            {clients.data.map((client) => (
              <li key={client.linkId} className="flex items-center gap-3 px-4 py-3">
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base font-semibold">{client.name}</span>
                  <span className="text-muted-foreground">Desde {formatSince(client.since)}</span>
                </div>
                <ConfirmButton
                  label="Encerrar"
                  title={`Encerrar o vínculo com ${client.name}?`}
                  description="Você deixa de acompanhar essa pessoa. Para voltar, será preciso um novo convite."
                  confirmLabel="Encerrar vínculo"
                  isRunning={end.isRunning}
                  onConfirm={() => remove(client.linkId)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}

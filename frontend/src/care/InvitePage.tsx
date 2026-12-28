import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { NUTRITIONIST_PAGE, profileHash } from '../session/profileRoutes.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useHashSubpage } from '../useHashTab.ts'
import { useSubmit } from '../useSubmit.ts'
import { acceptInvite, viewInvite } from './careApi.ts'
import { forgetInvite } from './pendingInvite.ts'

export function InvitePage() {
  const code = useHashSubpage() ?? ''
  const { resource: invite } = useAsyncResource(`invite:${code}`, (signal) => viewInvite(code, signal))
  const accept = useSubmit()

  function leave(hash: string) {
    forgetInvite()
    window.location.hash = hash
  }

  function confirm() {
    void accept.run(async () => {
      await acceptInvite(code)
      leave(profileHash(NUTRITIONIST_PAGE))
    })
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <PageHeader title="Convite" />
      {(invite.status === 'loading' || invite.status === 'idle') && (
        <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o convite" />
      )}
      {invite.status === 'error' && (
        <>
          <ErrorAlert title="Não foi possível abrir o convite">{invite.message}</ErrorAlert>
          <Button variant="outline" onClick={() => leave('#hoje')}>
            Ir para o meu diário
          </Button>
        </>
      )}
      {invite.status === 'success' && (
        <Card className="gap-4 px-4">
          <p className="text-base">
            <strong>{invite.data.name}</strong> (CRN-{invite.data.crnRegion} {invite.data.crn}) quer acompanhar a sua dieta.
          </p>
          <div className="flex flex-col gap-1">
            <p className="font-medium">Ao aceitar, essa pessoa poderá:</p>
            <ul className="list-disc pl-5 text-muted-foreground">
              <li>ver o que você registrar no diário e o seu peso, a partir de hoje</li>
              <li>criar e editar o seu plano alimentar</li>
              <li>ver o seu nome</li>
            </ul>
          </div>
          <p className="text-muted-foreground">Você pode encerrar o vínculo quando quiser, em Perfil. O CRN é informado pelo profissional e não é verificado.</p>
          {accept.error && <ErrorAlert title="Não foi possível aceitar">{accept.error}</ErrorAlert>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" disabled={accept.isRunning} onClick={() => leave('#hoje')}>
              Recusar
            </Button>
            <Button disabled={accept.isRunning} onClick={confirm}>
              {accept.isRunning && <Spinner aria-hidden />}
              Aceitar
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

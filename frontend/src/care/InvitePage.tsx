import { ErrorAlert } from '@/components/ErrorAlert'
import { PageHeader } from '@/components/PageHeader'
import { ResourceGate } from '@/components/ResourceGate'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { NUTRITIONIST_PAGE, profileHash } from '../session/profileRoutes.ts'
import { forgetResource, useAsyncResource } from '../useAsyncResource.ts'
import { useHashSubpage } from '../useHashTab.ts'
import { useSubmit } from '../useSubmit.ts'
import { acceptInvite, viewInvite } from './careApi.ts'

export function InvitePage() {
  const code = useHashSubpage() ?? ''
  const { resource: invite, reload } = useAsyncResource(`invite:${code}`, (signal) => viewInvite(code, signal))
  const accept = useSubmit()

  function confirm() {
    void accept.run(async () => {
      await acceptInvite(code)
      forgetResource('care-nutritionist')
      window.location.hash = profileHash(NUTRITIONIST_PAGE)
    })
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      <PageHeader title="Convite" />
      <ResourceGate
        resource={invite}
        reload={reload}
        loadingLabel="Carregando o convite"
        errorTitle="Não foi possível abrir o convite"
        errorAction={
          <Button asChild variant="outline">
            <a href="#hoje">Ir para o meu diário</a>
          </Button>
        }
      >
        {(nutritionist) => (
          <Card className="gap-4 px-4">
            <p className="text-base">
              <strong>{nutritionist.name}</strong> (CRN-{nutritionist.crnRegion} {nutritionist.crn}) quer acompanhar a sua dieta.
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
              <Button variant="outline" disabled={accept.isRunning} onClick={() => (window.location.hash = '#hoje')}>
                Recusar
              </Button>
              <Button disabled={accept.isRunning} onClick={confirm}>
                {accept.isRunning && <Spinner aria-hidden />}
                Aceitar
              </Button>
            </div>
          </Card>
        )}
      </ResourceGate>
    </div>
  )
}

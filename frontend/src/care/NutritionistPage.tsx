import { ErrorAlert } from '@/components/ErrorAlert'
import { SubpageHeader } from '@/components/SubpageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { profileHash } from '../session/profileRoutes.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { useSubmit } from '../useSubmit.ts'
import { endLink, fetchNutritionist } from './careApi.ts'
import { ConfirmButton } from './ConfirmButton.tsx'
import { formatSince } from './formatSince.ts'

export function NutritionistPage() {
  const { resource: nutritionist, reload } = useAsyncResource('care-nutritionist', fetchNutritionist)
  const end = useSubmit()

  function remove(linkId: string) {
    void end.run(async () => {
      await endLink(linkId)
      reload()
    })
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <SubpageHeader title="Meu nutricionista" backHref={profileHash()} backLabel="Voltar para o perfil" />
      {(nutritionist.status === 'loading' || nutritionist.status === 'idle') && (
        <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label="Carregando o nutricionista" />
      )}
      {nutritionist.status === 'error' && (
        <div className="flex flex-col gap-3">
          <ErrorAlert title="Não foi possível carregar">{nutritionist.message}</ErrorAlert>
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        </div>
      )}
      {nutritionist.status === 'success' && nutritionist.data === null && (
        <p className="text-center text-sm text-muted-foreground">
          Você não tem um nutricionista no Lyra. Peça a ele um link de convite.
        </p>
      )}
      {nutritionist.status === 'success' && nutritionist.data && (
        <>
          {end.error && <ErrorAlert title="Não foi possível encerrar o vínculo">{end.error}</ErrorAlert>}
          <Card className="gap-1 px-4">
            <p className="text-base font-semibold">{nutritionist.data.name}</p>
            <p className="text-muted-foreground">
              CRN-{nutritionist.data.crnRegion} {nutritionist.data.crn}
            </p>
            <p className="text-muted-foreground">Desde {formatSince(nutritionist.data.since)}</p>
          </Card>
          <ConfirmButton
            label="Encerrar vínculo"
            title={`Encerrar o vínculo com ${nutritionist.data.name}?`}
            description="Essa pessoa deixa de ver o seu diário e o seu peso na hora."
            confirmLabel="Encerrar"
            isRunning={end.isRunning}
            onConfirm={() => remove(nutritionist.data!.linkId)}
          />
        </>
      )}
    </div>
  )
}

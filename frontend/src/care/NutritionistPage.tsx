import { ErrorAlert } from '@/components/ErrorAlert'
import { ResourceGate } from '@/components/ResourceGate'
import { SubpageHeader } from '@/components/SubpageHeader'
import { Card } from '@/components/ui/card'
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
      <ResourceGate
        resource={nutritionist}
        reload={reload}
        loadingLabel="Carregando o nutricionista"
        errorTitle="Não foi possível carregar"
      >
        {(mine) =>
          mine === null ? (
            <p className="text-center text-sm text-muted-foreground">
              Você não tem um nutricionista no Lyra. Peça a ele um link de convite.
            </p>
          ) : (
            <>
              {end.error && <ErrorAlert title="Não foi possível encerrar o vínculo">{end.error}</ErrorAlert>}
              <Card className="gap-1 px-4">
                <p className="text-base font-semibold">{mine.name}</p>
                <p className="text-muted-foreground">
                  CRN-{mine.crnRegion} {mine.crn}
                </p>
                <p className="text-muted-foreground">Desde {formatSince(mine.since)}</p>
              </Card>
              <ConfirmButton
                label="Encerrar vínculo"
                title={`Encerrar o vínculo com ${mine.name}?`}
                description="Essa pessoa deixa de ver o seu diário e o seu peso na hora."
                confirmLabel="Encerrar"
                isRunning={end.isRunning}
                onConfirm={() => remove(mine.linkId)}
              />
            </>
          )
        }
      </ResourceGate>
    </div>
  )
}

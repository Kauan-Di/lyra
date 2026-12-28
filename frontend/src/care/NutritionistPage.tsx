import { ResourceGate } from '@/components/ResourceGate'
import { SubpageHeader } from '@/components/SubpageHeader'
import { Card } from '@/components/ui/card'
import { profileHash } from '../session/profileRoutes.ts'
import { useAsyncResource } from '../useAsyncResource.ts'
import { fetchNutritionist } from './careApi.ts'
import { EndLinkButton } from './EndLinkButton.tsx'
import { formatSince } from './formatSince.ts'

export function NutritionistPage() {
  const { resource: nutritionist, reload } = useAsyncResource('care-nutritionist', fetchNutritionist)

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
              <Card className="gap-1 px-4">
                <p className="text-base font-semibold">{mine.name}</p>
                <p className="text-muted-foreground">
                  CRN-{mine.crnRegion} {mine.crn}
                </p>
                <p className="text-muted-foreground">Desde {formatSince(mine.since)}</p>
              </Card>
              <EndLinkButton
                linkId={mine.linkId}
                name={mine.name}
                description="Essa pessoa deixa de ver o seu diário e o seu peso na hora."
                onEnded={reload}
              />
            </>
          )
        }
      </ResourceGate>
    </div>
  )
}

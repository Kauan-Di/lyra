import { ErrorAlert } from '@/components/ErrorAlert'
import { useSubmit } from '../useSubmit.ts'
import { endLink } from './careApi.ts'
import { ConfirmButton } from './ConfirmButton.tsx'

type Props = {
  linkId: string
  name: string
  description: string
  onEnded: () => void
}

export function EndLinkButton({ linkId, name, description, onEnded }: Props) {
  const end = useSubmit()

  function confirm() {
    void end.run(async () => {
      await endLink(linkId)
      onEnded()
    })
  }

  return (
    <>
      {end.error && <ErrorAlert title="Não foi possível encerrar o vínculo">{end.error}</ErrorAlert>}
      <div className="flex justify-center">
        <ConfirmButton
          label="Encerrar vínculo"
          title={`Encerrar o vínculo com ${name}?`}
          description={description}
          confirmLabel="Encerrar"
          isRunning={end.isRunning}
          onConfirm={confirm}
        />
      </div>
    </>
  )
}

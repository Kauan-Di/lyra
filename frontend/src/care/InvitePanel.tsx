import { useState } from 'react'
import { Copy, UserPlus } from 'lucide-react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { useSubmit } from '../useSubmit.ts'
import { createInvite, type Invite } from './careApi.ts'
import { formatSince } from './formatSince.ts'
import { inviteUrl } from './pendingInvite.ts'

export function InvitePanel() {
  const [invite, setInvite] = useState<Invite | null>(null)
  const [isCopied, setIsCopied] = useState(false)
  const create = useSubmit()
  const copy = useSubmit()

  function generate() {
    void create.run(async () => {
      setInvite(await createInvite())
      setIsCopied(false)
    })
  }

  function copyLink(url: string) {
    void copy.run(async () => {
      await navigator.clipboard.writeText(url)
      setIsCopied(true)
    })
  }

  return (
    <Card className="gap-3 px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">Envie um link para o paciente. Cada link serve para uma pessoa.</p>
        <Button disabled={create.isRunning} onClick={generate}>
          {create.isRunning ? <Spinner aria-hidden /> : <UserPlus aria-hidden />}
          Convidar paciente
        </Button>
      </div>
      {create.error && <ErrorAlert title="Não foi possível gerar o convite">{create.error}</ErrorAlert>}
      {invite && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Input aria-label="Link do convite" readOnly value={inviteUrl(invite.code)} onFocus={(event) => event.target.select()} />
            <Button variant="outline" onClick={() => copyLink(inviteUrl(invite.code))}>
              <Copy aria-hidden />
              {isCopied ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Vale até {formatSince(invite.expiresAt)}. Ele não aparece de novo depois que você sair daqui.</p>
          {copy.error && <ErrorAlert title="Não foi possível copiar">Selecione o link e copie.</ErrorAlert>}
        </div>
      )}
    </Card>
  )
}

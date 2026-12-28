import { useState, type FormEvent } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { SubpageHeader } from '@/components/SubpageHeader'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { profileHash } from '../session/profileRoutes.ts'
import { useSubmit } from '../useSubmit.ts'
import { ConfirmButton } from './ConfirmButton.tsx'
import { deleteProfessional, saveProfessional, type Professional } from './professionalApi.ts'

const REGIONS = Array.from({ length: 11 }, (_, index) => index + 1)

type Props = {
  professional: Professional | null
  onChange: (professional: Professional | null) => void
}

export function ProfessionalPage({ professional, onChange }: Props) {
  const [crn, setCrn] = useState(professional?.crn ?? '')
  const [region, setRegion] = useState(professional ? String(professional.crnRegion) : '')
  const save = useSubmit()
  const remove = useSubmit()
  const isBusy = save.isRunning || remove.isRunning
  const isUnchanged = professional !== null && crn === professional.crn && region === String(professional.crnRegion)

  function submit(event: FormEvent) {
    event.preventDefault()
    void save.run(async () => onChange(await saveProfessional({ crn, crnRegion: Number(region) })))
  }

  function turnOff() {
    void remove.run(async () => {
      await deleteProfessional()
      setCrn('')
      setRegion('')
      onChange(null)
    })
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <SubpageHeader title="Modo profissional" backHref={profileHash()} backLabel="Voltar para o perfil" />
      <p className="text-sm text-muted-foreground">
        Para nutricionistas. Ativa o Consultório, onde você acompanha seus pacientes. O seu diário continua igual.
      </p>
      {professional && (
        <p role="status" className="rounded-xl border bg-card px-4 py-3 text-sm">
          Modo profissional ativo: CRN-{professional.crnRegion} {professional.crn}
        </p>
      )}
      <form onSubmit={submit} aria-label="Dados profissionais" className="flex flex-col gap-4">
        {save.error && <ErrorAlert title="Não foi possível salvar">{save.error}</ErrorAlert>}
        <Field>
          <FieldLabel htmlFor="crn-region">Região do CRN</FieldLabel>
          <Select value={region} onValueChange={setRegion}>
            <SelectTrigger id="crn-region" className="w-full">
              <SelectValue placeholder="Escolha a região" />
            </SelectTrigger>
            <SelectContent>
              {REGIONS.map((number) => (
                <SelectItem key={number} value={String(number)}>
                  CRN-{number}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="crn">Número do CRN</FieldLabel>
          <Input id="crn" inputMode="numeric" maxLength={10} value={crn} onChange={(event) => setCrn(event.target.value)} />
        </Field>
        <Button type="submit" disabled={isBusy || isUnchanged || crn.trim() === '' || region === ''}>
          {save.isRunning && <Spinner aria-hidden />}
          {professional ? 'Salvar' : 'Ativar modo profissional'}
        </Button>
      </form>
      {professional && (
        <>
          {remove.error && <ErrorAlert title="Não foi possível desativar">{remove.error}</ErrorAlert>}
          <ConfirmButton
            label="Desativar modo profissional"
            title="Desativar o modo profissional?"
            description="Os vínculos com os seus pacientes são encerrados e os convites pendentes deixam de valer."
            confirmLabel="Desativar"
            isRunning={remove.isRunning}
            onConfirm={turnOff}
          />
        </>
      )}
    </div>
  )
}

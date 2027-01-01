import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { useOnline } from '../offline/useOnline.ts'
import { useSubmit } from '../useSubmit.ts'
import type { Meal } from './diaryApi.ts'

type Props = {
  meal: Meal
  options: string[]
  losesChanges: boolean
  onChoose: (mealName: string, optionName: string) => Promise<void>
}

export function MealOptionMenu({ meal, options, losesChanges, onChoose }: Props) {
  const { run, isRunning, error } = useSubmit()
  const isOnline = useOnline()
  const [asked, setAsked] = useState('')
  const [isConfirming, setIsConfirming] = useState(false)
  const selected = isRunning ? asked : (meal.selectedOption ?? '')

  function choose(option: string) {
    void run(() => onChoose(meal.name, option))
  }

  function ask(option: string) {
    if (option === selected) return
    setAsked(option)
    if (losesChanges) setIsConfirming(true)
    else choose(option)
  }

  return (
    <div className="min-w-0 flex-1">
      <DropdownMenu>
        <h2 className="text-base font-semibold tracking-tight">
          <DropdownMenuTrigger
            disabled={isRunning}
            className="group/options -mx-2 -my-1.5 flex max-w-full flex-col rounded-lg px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted"
          >
            <span className="flex items-center gap-1">
              {meal.name}{' '}
              {isRunning ? (
                <Spinner aria-label="Trocando a opção" className="size-4 text-muted-foreground" />
              ) : (
                <ChevronDown
                  aria-hidden
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/options:rotate-180 motion-reduce:transition-none"
                />
              )}
            </span>{' '}
            <span className="max-w-full truncate text-xs font-normal tracking-normal text-muted-foreground">{selected || 'Escolher opção'}</span>
          </DropdownMenuTrigger>
        </h2>
        <DropdownMenuContent align="start" className="w-auto max-w-72 min-w-48">
          {!isOnline && <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Conecte-se para trocar de opção.</DropdownMenuLabel>}
          <DropdownMenuRadioGroup value={selected} onValueChange={ask}>
            {options.map((option) => (
              <DropdownMenuRadioItem key={option} value={option} disabled={!isOnline} className="min-h-10 md:min-h-8">
                {option}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      {error && (
        <p role="alert" className="pt-2 text-xs text-destructive">
          Não foi possível trocar a opção. {error}
        </p>
      )}
      <AlertDialog open={isConfirming} onOpenChange={setIsConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Trocar para {asked}?</AlertDialogTitle>
            <AlertDialogDescription>
              O que você marcou ou mudou nos itens do plano em {meal.name} se perde. Os extras ficam.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => choose(asked)}>Trocar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

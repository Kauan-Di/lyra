import { useState } from 'react'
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
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

type Props = {
  label: string
  title: string
  description: string
  confirmLabel: string
  isRunning: boolean
  onConfirm: () => void
}

export function ConfirmButton({ label, title, description, confirmLabel, isRunning, onConfirm }: Props) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="ghost" className="text-destructive" disabled={isRunning} onClick={() => setIsOpen(true)}>
        {isRunning && <Spinner aria-hidden />}
        {label}
      </Button>
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onConfirm}>
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

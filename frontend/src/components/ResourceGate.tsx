import type { ReactNode } from 'react'
import { ErrorAlert } from '@/components/ErrorAlert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import type { Resource } from '../useAsyncResource.ts'

type Props<T> = {
  resource: Resource<T>
  reload: () => void
  loadingLabel: string
  errorTitle: string
  errorAction?: ReactNode
  children: (data: T) => ReactNode
}

export function ResourceGate<T>({ resource, reload, loadingLabel, errorTitle, errorAction, children }: Props<T>) {
  if (resource.status === 'success') return children(resource.data)
  if (resource.status === 'error') {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
        <ErrorAlert title={errorTitle}>{resource.message}</ErrorAlert>
        {errorAction ?? (
          <Button variant="outline" onClick={reload}>
            Tentar de novo
          </Button>
        )}
      </div>
    )
  }
  return <Spinner className="mx-auto my-10 size-6 text-muted-foreground" aria-label={loadingLabel} />
}

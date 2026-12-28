import { useEffect, useState } from 'react'
import { onUnauthorized } from '../http.ts'
import { forgetOfflineData } from '../offline/pendingWrites.ts'
import { clearResourceCache, useAsyncResource, type Resource } from '../useAsyncResource.ts'
import { deleteAccount as requestAccountDeletion, fetchMe, logout, type User } from './sessionApi.ts'

const SIGNED_IN_KEY = 'lyra:signed-in'

export function hasSignedInBefore(): boolean {
  return localStorage.getItem(SIGNED_IN_KEY) !== null
}

export type Session =
  | { status: 'loading' }
  | { status: 'signed-in'; user: User }
  | { status: 'signed-out' }
  | { status: 'error'; message: string }

export function useSession(): {
  session: Session
  retry: () => void
  refreshUser: () => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
} {
  const { resource, reload } = useAsyncResource('me', fetchMe)
  const [isEnded, setIsEnded] = useState(false)

  useEffect(() => onUnauthorized(end), [])

  const session = toSession(resource, isEnded)

  useEffect(() => {
    if (session.status === 'signed-in') localStorage.setItem(SIGNED_IN_KEY, 'true')
    if (session.status === 'signed-out') localStorage.removeItem(SIGNED_IN_KEY)
  }, [session.status])

  function end() {
    clearResourceCache()
    void forgetOfflineData()
    setIsEnded(true)
  }

  async function signOut() {
    await logout()
    end()
  }

  async function deleteAccount() {
    await requestAccountDeletion()
    end()
  }

  function retry() {
    setIsEnded(false)
    reload()
  }

  return { session, retry, refreshUser: reload, signOut, deleteAccount }
}

function toSession(resource: Resource<User | null>, isEnded: boolean): Session {
  if (isEnded) return { status: 'signed-out' }
  if (resource.status === 'error') return { status: 'error', message: resource.message }
  if (resource.status === 'success') {
    return resource.data ? { status: 'signed-in', user: resource.data } : { status: 'signed-out' }
  }
  return { status: 'loading' }
}

export const INVITE_TAB = 'convite'

const STORAGE_KEY = 'lyra-invite'
const PREFIX = `#${INVITE_TAB}/`

export function inviteUrl(code: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}${PREFIX}${code}`
}

export function keepInviteThroughSignIn() {
  if (window.location.hash.startsWith(PREFIX)) {
    sessionStorage.setItem(STORAGE_KEY, window.location.hash)
    return
  }
  const kept = sessionStorage.getItem(STORAGE_KEY)
  if (kept) window.history.replaceState(null, '', kept)
}

export function forgetInvite() {
  sessionStorage.removeItem(STORAGE_KEY)
}

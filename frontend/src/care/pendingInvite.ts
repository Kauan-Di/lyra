export const INVITE_TAB = 'convite'

const STORAGE_KEY = 'lyra-invite'
const PREFIX = `#${INVITE_TAB}/`

export function inviteUrl(code: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}${PREFIX}${code}`
}

export function keepInviteForSignIn() {
  if (window.location.hash.startsWith(PREFIX)) sessionStorage.setItem(STORAGE_KEY, window.location.hash)
}

export function restoreKeptInvite() {
  const kept = sessionStorage.getItem(STORAGE_KEY)
  sessionStorage.removeItem(STORAGE_KEY)
  if (kept && !window.location.hash) window.history.replaceState(null, '', kept)
}

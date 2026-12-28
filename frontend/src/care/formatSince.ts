const DATE = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

export function formatSince(instant: string): string {
  return DATE.format(new Date(instant))
}

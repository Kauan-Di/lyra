const DATE = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

export function formatSince(instant: string): string {
  return DATE.format(new Date(instant))
}

const SERVER_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' })

export function sinceDay(instant: string): string {
  return SERVER_DAY.format(new Date(instant))
}

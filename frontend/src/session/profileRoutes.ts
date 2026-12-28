export const EDIT_PAGE = 'editar'
export const PROFESSIONAL_PAGE = 'profissional'

export function profileHash(page?: typeof EDIT_PAGE | typeof PROFESSIONAL_PAGE): string {
  return page ? `#perfil/${page}` : '#perfil'
}

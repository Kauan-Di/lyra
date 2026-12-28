export const EDIT_PAGE = 'editar'
export const PROFESSIONAL_PAGE = 'profissional'
export const NUTRITIONIST_PAGE = 'nutricionista'

export function profileHash(page?: typeof EDIT_PAGE | typeof PROFESSIONAL_PAGE | typeof NUTRITIONIST_PAGE): string {
  return page ? `#perfil/${page}` : '#perfil'
}

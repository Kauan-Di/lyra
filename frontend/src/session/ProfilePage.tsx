import type { ReactNode } from 'react'
import { Download, LogOut, HeartHandshake, Stethoscope, Trash2, UserRound, Users } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { NutritionistPage } from '../care/NutritionistPage.tsx'
import { ProfessionalGate } from '../care/ProfessionalGate.tsx'
import { ProfessionalPage } from '../care/ProfessionalPage.tsx'
import { professionalOf, type ProfessionalState } from '../care/useProfessional.ts'
import type { ThemeChoice } from '../theme.ts'
import { ENTER_CLASS, useDirection } from '../useDirection.ts'
import { useHashSubpage } from '../useHashTab.ts'
import { useAccountActions } from './accountActions.ts'
import { AccountErrors, DeleteAccountDialog } from './AccountShared.tsx'
import { AppearanceSheet } from './AppearanceSheet.tsx'
import { EditProfilePage } from './EditProfilePage.tsx'
import { EDIT_PAGE, NUTRITIONIST_PAGE, PROFESSIONAL_PAGE, profileHash } from './profileRoutes.ts'
import { SettingsGroup, SettingsLink, SettingsRow } from './SettingsList.tsx'
import type { User } from './sessionApi.ts'
import { UserAvatar } from './UserAvatar.tsx'

const LIST_RANK = 0
const PAGE_RANK = 1

type Props = {
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  refreshUser: () => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
  professional: ProfessionalState
}

export function ProfilePage({ user, theme, onThemeChange, refreshUser, signOut, deleteAccount, professional }: Props) {
  const subpage = useHashSubpage()
  const direction = useDirection(subpage === null ? LIST_RANK : PAGE_RANK)
  const actions = useAccountActions(signOut, deleteAccount)
  const profile = professionalOf(professional)

  if (subpage === EDIT_PAGE) return <Subpage><EditProfilePage user={user} refreshUser={refreshUser} /></Subpage>

  if (subpage === NUTRITIONIST_PAGE) return <Subpage><NutritionistPage /></Subpage>

  if (subpage === PROFESSIONAL_PAGE) {
    return (
      <Subpage>
        <ProfessionalGate state={professional}>
          {(loaded) => <ProfessionalPage professional={loaded} onChange={professional.change} />}
        </ProfessionalGate>
      </Subpage>
    )
  }

  return (
    <div className={cn('mx-auto flex max-w-3xl flex-col gap-6', direction && ENTER_CLASS[direction])}>
      <h1 className="text-2xl font-semibold tracking-tight">Perfil</h1>
      <div className="flex flex-col items-center gap-2 text-center">
        <UserAvatar user={user} className="size-20 text-3xl" />
        <div className="flex flex-col">
          <span className="text-lg font-semibold">{user.name}</span>
          <span className="text-sm text-muted-foreground">{user.email}</span>
        </div>
      </div>
      <SettingsGroup>
        <SettingsLink href={profileHash(EDIT_PAGE)} icon={UserRound} label="Editar perfil" hasChevron />
      </SettingsGroup>
      <SettingsGroup title="Preferências">
        <AppearanceSheet theme={theme} onThemeChange={onThemeChange} />
      </SettingsGroup>
      <SettingsGroup title="Nutricionista">
        <SettingsLink href={profileHash(NUTRITIONIST_PAGE)} icon={HeartHandshake} label="Meu nutricionista" hasChevron />
        <SettingsLink
          href={profileHash(PROFESSIONAL_PAGE)}
          icon={Stethoscope}
          label="Modo profissional"
          value={profile ? 'Ativo' : undefined}
          hasChevron
        />
        {profile && <SettingsLink href="#consultorio" icon={Users} label="Abrir consultório" hasChevron />}
      </SettingsGroup>
      <AccountErrors actions={actions} />
      <SettingsGroup title="Dados">
        <SettingsRow
          icon={actions.download.isRunning ? Spinner : Download}
          label="Exportar meus dados"
          disabled={actions.download.isRunning}
          onClick={actions.exportData}
        />
        <SettingsRow icon={actions.exit.isRunning ? Spinner : LogOut} label="Sair" disabled={actions.exit.isRunning} onClick={actions.leave} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          icon={actions.removal.isRunning ? Spinner : Trash2}
          label="Excluir conta"
          isDanger
          disabled={actions.removal.isRunning}
          onClick={() => actions.setIsConfirmingRemoval(true)}
        />
      </SettingsGroup>
      <DeleteAccountDialog actions={actions} />
    </div>
  )
}

function Subpage({ children }: { children: ReactNode }) {
  return <div className={ENTER_CLASS.next}>{children}</div>
}

import type { ComponentProps } from 'react'
import { ChevronsUpDown, Download, HeartHandshake, LogOut, Stethoscope, Trash2 } from 'lucide-react'
import { SidebarMenuButton } from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Spinner } from '@/components/ui/spinner'
import { isThemeChoice, type ThemeChoice } from '../theme.ts'
import { AccountErrors, DeleteAccountDialog } from './AccountShared.tsx'
import { THEME_LABELS, useAccountActions, type Actions } from './accountActions.ts'
import type { User } from './sessionApi.ts'
import { UserAvatar } from './UserAvatar.tsx'
import { NUTRITIONIST_PAGE, PROFESSIONAL_PAGE, profileHash } from './profileRoutes.ts'

type Props = {
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

export function AccountMenu(props: Props) {
  const actions = useAccountActions(props.signOut, props.deleteAccount)

  return (
    <>
      <AccountDropdown {...props} actions={actions} />
      <DeleteAccountDialog actions={actions} />
    </>
  )
}

function AccountButton({ user, ...props }: ComponentProps<typeof SidebarMenuButton> & { user: User }) {
  return (
    <SidebarMenuButton {...props} size="lg" aria-label="Conta">
      <UserAvatar user={user} className="size-8 text-sm" />
      <span className="flex min-w-0 flex-1 flex-col text-left group-data-[collapsible=icon]:hidden">
        <span className="truncate text-sm font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">{user.email}</span>
      </span>
      <ChevronsUpDown className="text-muted-foreground group-data-[collapsible=icon]:hidden" aria-hidden />
    </SidebarMenuButton>
  )
}

function AccountDropdown({ user, theme, onThemeChange, actions }: Props & { actions: Actions }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <AccountButton user={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="glass w-64 bg-(--glass-surface) [--glass-tint:var(--glass-sheet)]">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate">{user.name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Tema</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => isThemeChoice(value) && onThemeChange(value)}>
          {THEME_LABELS.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value} onSelect={(event) => event.preventDefault()}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href={profileHash(NUTRITIONIST_PAGE)}>
            <HeartHandshake aria-hidden />
            Meu nutricionista
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={profileHash(PROFESSIONAL_PAGE)}>
            <Stethoscope aria-hidden />
            Modo profissional
          </a>
        </DropdownMenuItem>
        <div className="flex flex-col gap-2 empty:hidden">
          <AccountErrors actions={actions} />
        </div>
        <DropdownMenuItem
          disabled={actions.download.isRunning}
          onSelect={(event) => {
            event.preventDefault()
            actions.exportData()
          }}
        >
          {actions.download.isRunning ? <Spinner aria-hidden /> : <Download aria-hidden />}
          Exportar meus dados
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={actions.exit.isRunning}
          onSelect={(event) => {
            event.preventDefault()
            actions.leave()
          }}
        >
          {actions.exit.isRunning ? <Spinner aria-hidden /> : <LogOut aria-hidden />}
          Sair
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={actions.removal.isRunning} onSelect={() => actions.setIsConfirmingRemoval(true)}>
          {actions.removal.isRunning ? <Spinner aria-hidden /> : <Trash2 aria-hidden />}
          Excluir conta
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

import { MotionConfig, motion } from 'motion/react'
import { NotebookPen, Plus, Stethoscope, Users } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { CalendarIcon, PlanIcon, ProfileIcon, SummaryIcon, WeightIcon } from './NavIcons.tsx'
import { TODAY_HASH } from './diary/dayRoutes.ts'
import { AccountMenu } from './session/AccountMenu.tsx'
import type { User } from './session/sessionApi.ts'
import type { ThemeChoice } from './theme.ts'
import type { Tab } from './useHashTab.ts'

const NAV: { tab: Tab; label: string; icon: typeof PlanIcon; onlyOnPhone?: boolean }[] = [
  { tab: 'hoje', label: 'Hoje', icon: CalendarIcon },
  { tab: 'resumo', label: 'Resumo', icon: SummaryIcon },
  { tab: 'plano', label: 'Plano', icon: PlanIcon },
  { tab: 'peso', label: 'Peso', icon: WeightIcon },
  { tab: 'perfil', label: 'Perfil', icon: ProfileIcon },
]

const PHONE_LINK =
  'relative isolate flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-(--glass-pill-foreground)'
const SIDEBAR_GROUPS: { label: string; tabs: Tab[] }[] = [
  { label: 'Acompanhar', tabs: ['hoje', 'resumo', 'peso'] },
  { label: 'Dieta', tabs: ['plano'] },
]
const PILL_TRANSITION = { type: 'spring', duration: 0.4, bounce: 0.15 } as const

export function BottomNav({ tab }: { tab: Tab }) {
  return (
    <nav
      aria-label="Principal"
      className="glass glass-bar glass-raised fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 flex justify-around rounded-full p-1.5"
    >
      <MotionConfig reducedMotion="user">
        {NAV.map(({ tab: target, label, icon: Icon }) => (
          <motion.a
            key={target}
            href={`#${target}`}
            aria-current={tab === target ? 'page' : undefined}
            className={PHONE_LINK}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', duration: 0.3, bounce: 0.4 }}
          >
            {tab === target && (
              <motion.span
                layoutId="nav-pill"
                aria-hidden
                className="glass-raised absolute inset-0 -z-10 rounded-[inherit] bg-(--glass-pill)"
                transition={PILL_TRANSITION}
              />
            )}
            <motion.span
              className="flex"
              key={tab === target ? 'active' : 'idle'}
              initial={tab === target ? { scale: 0.7 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.35, bounce: 0.5 }}
            >
              <Icon className="size-5" weight={tab === target ? 'fill' : 'regular'} aria-hidden />
            </motion.span>
            {label}
          </motion.a>
        ))}
      </MotionConfig>
    </nav>
  )
}

type SidebarTabProps = { target: Tab; label: string; icon: typeof PlanIcon | typeof Users; isCurrent: boolean }

function SidebarTab({ target, label, icon: Icon, isCurrent }: SidebarTabProps) {
  return (
    <SidebarMenuItem>
      {isCurrent && (
        <motion.span
          layoutId="nav-pill"
          aria-hidden
          className="glass-raised absolute inset-0 rounded-lg bg-(--glass-pill)"
          transition={PILL_TRANSITION}
        />
      )}
      <SidebarMenuButton
        asChild
        isActive={isCurrent}
        tooltip={label}
        className="relative h-9 data-active:bg-transparent data-active:font-semibold"
      >
        <a href={`#${target}`} aria-current={isCurrent ? 'page' : undefined}>
          <Icon weight={isCurrent ? 'fill' : 'regular'} aria-hidden />
          <span>{label}</span>
        </a>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

const AREAS: { target: Tab; label: string; icon: typeof Users }[] = [
  { target: 'hoje', label: 'Meu diário', icon: NotebookPen },
  { target: 'consultorio', label: 'Consultório', icon: Stethoscope },
]

function AreaSwitch({ isOffice }: { isOffice: boolean }) {
  return (
    <nav aria-label="Áreas">
      <SidebarMenu className="grid grid-cols-2 rounded-lg bg-muted p-1 group-data-[collapsible=icon]:grid-cols-1 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
        {AREAS.map(({ target, label, icon: Icon }) => {
          const isCurrent = isOffice === (target === 'consultorio')
          return (
            <SidebarMenuItem key={target}>
              <SidebarMenuButton
                asChild
                isActive={isCurrent}
                tooltip={label}
                className="justify-center data-active:bg-background data-active:shadow-sm"
              >
                <a href={`#${target}`} aria-current={isCurrent ? 'true' : undefined}>
                  <Icon className="hidden group-data-[collapsible=icon]:block" aria-hidden />
                  <span className="group-data-[collapsible=icon]:sr-only">{label}</span>
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
      </SidebarMenu>
    </nav>
  )
}

type AppSidebarProps = {
  tab: Tab
  isProfessional: boolean
  user: User
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<void>
}

export function AppSidebar({ tab, isProfessional, ...account }: AppSidebarProps) {
  const isOffice = isProfessional && tab === 'consultorio'
  const groups = isOffice ? [] : SIDEBAR_GROUPS

  return (
    <TooltipProvider>
      <MotionConfig reducedMotion="user">
        <Sidebar collapsible="icon">
          <SidebarHeader className="gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2 text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">Lyra</span>
              <SidebarTrigger aria-label="Recolher ou abrir o menu" />
            </div>
            {isProfessional && <AreaSwitch isOffice={isOffice} />}
            {!isOffice && (
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip="Registrar alimento"
                    className="h-9 justify-center bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
                  >
                    <a href={`${TODAY_HASH}/adicionar`}>
                      <Plus aria-hidden />
                      <span className="group-data-[collapsible=icon]:hidden">Registrar alimento</span>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            )}
          </SidebarHeader>
          <SidebarContent>
            <nav aria-label="Principal">
              {isOffice && (
                <SidebarGroup>
                  <SidebarGroupLabel>Consultório</SidebarGroupLabel>
                  <SidebarMenu>
                    <SidebarTab target="consultorio" label="Pacientes" icon={Users} isCurrent />
                  </SidebarMenu>
                </SidebarGroup>
              )}
              {groups.map(({ label, tabs }) => (
                <SidebarGroup key={label}>
                  <SidebarGroupLabel>{label}</SidebarGroupLabel>
                  <SidebarMenu>
                    {NAV.filter((item) => tabs.includes(item.tab))
                      .sort((first, second) => tabs.indexOf(first.tab) - tabs.indexOf(second.tab))
                      .map((item) => (
                        <SidebarTab key={item.tab} target={item.tab} label={item.label} icon={item.icon} isCurrent={tab === item.tab} />
                      ))}
                  </SidebarMenu>
                </SidebarGroup>
              ))}
            </nav>
          </SidebarContent>
          <SidebarFooter>
            <AccountMenu {...account} />
          </SidebarFooter>
          <SidebarRail aria-label="Alternar o menu" title="Alternar o menu" />
        </Sidebar>
      </MotionConfig>
    </TooltipProvider>
  )
}

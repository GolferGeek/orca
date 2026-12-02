import { useTranslate } from '@/i18n/use-translate'
import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { hasCustomTitleBar, hasMacTrafficLights } from '@/app-shell/chrome/app-window-chrome'
import { CalmCockpitSidebar } from './CalmCockpitSidebar'
import { CalmCockpitTabs } from './CalmCockpitTabs'
import { useCalmCockpit } from './CalmCockpitProvider'
import { CalmModeSwitch } from './CalmModeSwitch'
import { CalmIconButton } from './cockpit-presentation'
import { CalmUpdatesView } from './CalmUpdatesView'
import './calm-cockpit.css'

export function CalmCockpitTitlebar({ fullScreen }: { fullScreen: boolean }): React.JSX.Element {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const desktop = matchMedia('(min-width: 720px)')
    const closeOnDesktop = (): void => {
      if (desktop.matches) {
        setOpen(false)
      }
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])
  return (
    <header className="titlebar shrink-0 gap-1 px-2">
      {hasMacTrafficLights && !fullScreen && <div className="titlebar-traffic-light-pad" />}
      <div data-calm-no-drag="" className="min-[720px]:hidden">
        <CalmIconButton
          label={t('calm.openNav', 'Open navigation')}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu />
        </CalmIconButton>
      </div>
      <CalmModeSwitch />
      <div className="flex-1" />
      {hasCustomTitleBar && <div className="window-controls-titlebar-spacer" />}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" aria-describedby={undefined} className="max-w-72">
          <SheetHeader>
            <SheetTitle>{t('calm.conversations', 'Conversations')}</SheetTitle>
          </SheetHeader>
          <CalmCockpitSidebar onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </header>
  )
}

export function CalmCockpitDesktopSidebar(): React.JSX.Element {
  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card min-[720px]:flex">
      <CalmCockpitSidebar />
    </aside>
  )
}

export function CalmCockpitMainStrip(): React.JSX.Element {
  return <CalmCockpitTabs />
}

export function CalmCockpitCanvas(): React.JSX.Element | null {
  const t = useTranslate()
  const cockpit = useCalmCockpit()
  if (!cockpit || cockpit.nativeTabId) {
    return null
  }
  const chat = cockpit.activeChat
  if (!chat) {
    return <CalmUpdatesView />
  }
  const available = cockpit.botByKey.has(chat.botKey)
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-background px-5 text-center">
      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-muted-foreground">
          {available
            ? t('calm.chatNotOpen', 'Conversation isn’t open.')
            : t('calm.agentUnavailable', 'This conversation’s agent is unavailable.')}
        </p>
        {available && (
          <Button type="button" variant="outline" size="sm" onClick={() => cockpit.openChat(chat)}>
            {t('calm.retry', 'Retry')}
          </Button>
        )}
      </div>
    </div>
  )
}

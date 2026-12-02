import { useTranslate } from '@/i18n/use-translate'
import { Pin, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useCalmCockpit } from './CalmCockpitProvider'
import { CalmAvatar, CalmIconButton, CalmStatusDot } from './cockpit-presentation'
import { calmChatKey } from './orca-adapter'
import { toggleCalmPin, useCalmPreferences } from './cockpit-preferences'

export function CalmCockpitTabs(): React.JSX.Element | null {
  const t = useTranslate()
  const cockpit = useCalmCockpit()
  const { tabs, activeKey } = useCalmPreferences()
  if (!cockpit) {
    return null
  }

  return (
    <nav
      aria-label={t('calm.openConversations', 'Open conversations')}
      className="scrollbar-sleek flex min-w-0 shrink-0 items-center gap-1 overflow-x-auto border-b border-border bg-card px-2 py-1"
    >
      {[...tabs]
        .sort((a, b) => Number(b.pinned) - Number(a.pinned))
        .map((saved) => {
          const key = calmChatKey(saved)
          const chat = cockpit.chatByKey.get(key)
          const bot = cockpit.botByKey.get(saved.botKey)
          const title = chat?.title ?? saved.title
          return (
            <div
              key={key}
              className="flex max-w-64 shrink-0 items-center rounded-md border border-transparent pr-0.5 has-aria-current:border-border has-aria-current:bg-background"
            >
              <Button
                type="button"
                size="sm"
                variant="ghost-inset"
                className="min-w-0 justify-start"
                aria-current={key === activeKey ? 'page' : undefined}
                aria-disabled={!bot}
                title={title}
                onClick={() => cockpit.openChat(chat ?? saved)}
              >
                <CalmAvatar name={bot?.name ?? '?'} />
                <CalmStatusDot status={chat?.status} />
                <span className="truncate">{title}</span>
              </Button>
              <CalmIconButton
                label={
                  saved.pinned ? t('calm.unpinChat', 'Unpin chat') : t('calm.pinChat', 'Pin chat')
                }
                className="size-7"
                aria-pressed={saved.pinned}
                onClick={() => toggleCalmPin(key)}
              >
                <Pin className={saved.pinned ? 'size-3.5 fill-current' : 'size-3.5'} />
              </CalmIconButton>
              {!saved.pinned && (
                <CalmIconButton
                  label={t('calm.closeTab', 'Close chat tab')}
                  className="size-7"
                  onClick={() => cockpit.closeTab(key)}
                >
                  <X className="size-3.5" />
                </CalmIconButton>
              )}
            </div>
          )
        })}
      <CalmIconButton
        label={t('calm.newSelectedChat', 'New chat with selected agent')}
        disabled={!cockpit.selectedBot || cockpit.creating}
        onClick={cockpit.newChat}
      >
        <Plus />
      </CalmIconButton>
    </nav>
  )
}

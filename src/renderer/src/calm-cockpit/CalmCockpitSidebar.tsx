import { useTranslate } from '@/i18n/use-translate'
import { useState } from 'react'
import { Bell, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useCalmCockpit } from './CalmCockpitProvider'
import { CalmGroupMenu } from './CalmGroupMenu'
import { useCalmPreferences } from './cockpit-preferences'
import { CalmAvatar, CalmIconButton, CalmStatusDot } from './cockpit-presentation'
import { calmBotKey, calmChatKey, type CalmChat } from './orca-adapter'

export function CalmCockpitSidebar({
  onNavigate
}: {
  onNavigate?: () => void
}): React.JSX.Element | null {
  const t = useTranslate()
  const cockpit = useCalmCockpit()
  const { groups, assignments, tabs } = useCalmPreferences()
  const [all, setAll] = useState(false)
  const [showAutomation, setShowAutomation] = useState(false)
  if (!cockpit) {
    return null
  }
  const { bots, chats, selectedBot, activeChat, creating } = cockpit
  const selectedKey = selectedBot && calmBotKey(selectedBot)
  const activeKey = activeChat && calmChatKey(activeChat)
  const openKeys = new Set(tabs.map(calmChatKey))
  const updateCount = chats.filter((chat) => chat.status).length
  const visibleChats = all ? chats : chats.filter((chat) => chat.botKey === selectedKey)
  const automations = visibleChats.filter((chat) => chat.automation)

  function renderChat(chat: CalmChat): React.JSX.Element {
    const key = calmChatKey(chat)
    const bot = cockpit?.botByKey.get(chat.botKey)
    return (
      <Button
        key={key}
        type="button"
        variant={key === activeKey ? 'secondary' : 'ghost-inset'}
        size="sm"
        className="w-full justify-start"
        aria-current={key === activeKey ? 'page' : undefined}
        title={chat.title}
        onClick={() => {
          cockpit?.openChat(chat)
          onNavigate?.()
        }}
      >
        {all && bot && <CalmAvatar name={bot.name} />}
        <span className="min-w-0 flex-1 truncate text-left">{chat.title}</span>
        <CalmStatusDot status={chat.status} />
        {openKeys.has(key) && (
          <span className="text-xs text-muted-foreground">{t('calm.tab', 'tab')}</span>
        )}
      </Button>
    )
  }

  return (
    <nav
      aria-label={t('calm.mode', 'Calm Cockpit')}
      className="scrollbar-sleek min-h-0 flex-1 overflow-y-auto p-3"
    >
      <div className="flex flex-col gap-1">
        <Button
          type="button"
          className="justify-start"
          disabled={!selectedBot || creating}
          onClick={() => {
            cockpit.newChat()
            onNavigate?.()
          }}
        >
          <Plus /> {t('calm.newChat', 'New chat')}
        </Button>
        <Button
          type="button"
          variant={activeChat ? 'ghost-inset' : 'secondary'}
          className="justify-start"
          aria-current={!activeChat ? 'page' : undefined}
          onClick={() => {
            cockpit.showUpdates()
            onNavigate?.()
          }}
        >
          <Bell /> {t('calm.updates', 'Updates')}
          {updateCount > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {updateCount}
            </Badge>
          )}
        </Button>
      </div>
      {groups.map((group) => (
        <section key={group.id} className="mt-4">
          <h2 className="mb-1 px-2 text-xs font-medium text-muted-foreground">{group.name}</h2>
          {bots
            .filter((bot) => {
              const defaultGroup = /personal|grok|life/i.test(bot.name) ? 'personal' : 'coding'
              return (assignments[calmBotKey(bot)] ?? defaultGroup) === group.id
            })
            .map((bot) => {
              const key = calmBotKey(bot)
              const botChats = chats.filter((chat) => chat.botKey === key)
              const status = botChats.some((chat) => chat.status === 'working')
                ? 'working'
                : botChats.find((chat) => chat.status === 'ready')?.status
              return (
                <div key={key} className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant={key === selectedKey ? 'secondary' : 'ghost-inset'}
                    size="sm"
                    className="min-w-0 flex-1 justify-start"
                    aria-pressed={key === selectedKey}
                    onClick={() => {
                      cockpit.selectBot(bot)
                      onNavigate?.()
                    }}
                  >
                    <CalmAvatar name={bot.name} />
                    <span className="min-w-0 flex-1 truncate text-left">{bot.name}</span>
                    <CalmStatusDot status={status} />
                  </Button>
                  <CalmGroupMenu botKey={key} botName={bot.name} currentGroup={group} />
                </div>
              )
            })}
        </section>
      ))}
      <section
        aria-label={t('calm.conversations', 'Conversations')}
        className="mt-4 border-t border-border pt-3"
      >
        <div className="mb-2 flex items-center gap-1">
          <div className="flex min-w-0 flex-1 gap-0.5 rounded-md bg-muted p-0.5">
            <Button
              type="button"
              variant={all ? 'ghost-inset' : 'outline'}
              size="toolbar"
              className="min-w-0 flex-1"
              aria-pressed={!all}
              onClick={() => setAll(false)}
            >
              <span className="truncate">
                {selectedBot?.name ?? t('calm.selectedAgent', 'Selected agent')}
              </span>
            </Button>
            <Button
              type="button"
              variant={all ? 'outline' : 'ghost-inset'}
              size="toolbar"
              className="flex-1"
              aria-pressed={all}
              onClick={() => setAll(true)}
            >
              {t('calm.allChats', 'All chats')}
            </Button>
          </div>
          <CalmIconButton
            label={t('calm.newSelectedChat', 'New chat with selected agent')}
            disabled={!selectedBot || creating}
            onClick={() => {
              cockpit.newChat()
              onNavigate?.()
            }}
          >
            <Plus />
          </CalmIconButton>
        </div>
        {visibleChats.filter((chat) => !chat.automation).map(renderChat)}
        {automations.length > 0 && (
          <>
            <Button
              type="button"
              variant="disclosure"
              size="sm"
              aria-expanded={showAutomation}
              className="mt-1 w-full justify-start"
              onClick={() => setShowAutomation(!showAutomation)}
            >
              {t('calm.hiddenAutomation', 'Hidden automation runs ({{count}})', {
                count: automations.length
              })}
            </Button>
            {showAutomation && automations.map(renderChat)}
          </>
        )}
      </section>
    </nav>
  )
}

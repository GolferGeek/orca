import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { useCalmCockpit } from './CalmCockpitProvider'
import { CalmAvatar, CalmStatusDot } from './cockpit-presentation'
import { calmChatKey } from './orca-adapter'

export function CalmUpdatesView(): React.JSX.Element | null {
  const t = useTranslate()
  const cockpit = useCalmCockpit()
  if (!cockpit) {
    return null
  }
  const updates = cockpit.chats.filter((chat) => chat.status)
  return (
    <div className="scrollbar-sleek absolute inset-0 z-20 overflow-y-auto bg-background">
      <section
        className="mx-auto flex max-w-2xl flex-col gap-3 px-5 py-8"
        aria-labelledby="calm-updates-title"
      >
        <h1 id="calm-updates-title" className="mb-2 text-xl font-semibold">
          {t('calm.updates', 'Updates')}
        </h1>
        {updates.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {cockpit.bots.length
              ? t('calm.noUpdates', 'No working or unread conversations.')
              : t('calm.noAgents', 'No agents found. Add or pair an agent in Regular Orca.')}
          </p>
        )}
        {updates.map((chat) => {
          const name = cockpit.botByKey.get(chat.botKey)?.name ?? t('calm.agent', 'Agent')
          return (
            <Button
              key={calmChatKey(chat)}
              type="button"
              variant="outline"
              className="h-auto min-h-12 justify-start text-left"
              onClick={() => cockpit.openChat(chat)}
            >
              <CalmAvatar name={name} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{chat.title}</span>
                <span className="truncate text-xs text-muted-foreground">{name}</span>
              </span>
              <CalmStatusDot status={chat.status} />
              <span className="text-xs text-muted-foreground">
                {chat.status === 'working'
                  ? t('calm.working', 'Working')
                  : t('calm.ready', 'Ready')}
              </span>
            </Button>
          )
        })}
      </section>
    </div>
  )
}

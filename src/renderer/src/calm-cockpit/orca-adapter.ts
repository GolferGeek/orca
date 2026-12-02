import { translate } from '@/i18n/i18n'
import { useMemo } from 'react'
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { selectFocusedChatTab } from '@/lib/focused-chat-workers'
import { structuredAgentSessionOwnerForTab } from '@/runtime/native-chat/session-ownership/structured-agent-session-owner'
import { startBotSession, useBots } from '@/lib/bot-catalog'
import { botRefKey } from '@/lib/bot-hosts'
import { botErrorMessage } from '@/components/bots/bot-presentation'
import { openBotSession } from '@/components/bots/bot-session-open'
import { useBotChatTree } from '@/components/bots/use-bot-chat-tree'
import type { Bot } from '../../../shared/bot-types'
import { chatRunningCount, chatWaitingCount } from '../../../shared/bots/bot-chat-tree'
import { folderWorkspaceKey } from '../../../shared/workspace/identity/workspace-scope'

export type CalmBot = Bot
export type CalmStatus = 'working' | 'ready'
export type CalmChatRef = { botKey: string; sessionId: string; title: string }
export type CalmChat = CalmChatRef & {
  status?: CalmStatus
  automation: boolean
  lastActiveAt: number
  liveSessionId?: string
}

export const calmBotKey = botRefKey

export function calmChatKey(chat: CalmChatRef): string {
  return JSON.stringify([chat.botKey, chat.sessionId])
}

export function useCalmBots(enabled: boolean): readonly CalmBot[] {
  return useBots(enabled)
}

export function useCalmBotChats(bot: CalmBot): readonly CalmChat[] {
  const { chats } = useBotChatTree(bot)
  const botKey = calmBotKey(bot)
  return useMemo(
    () =>
      chats
        .filter((chat) => !chat.run)
        .map((chat) => ({
          botKey,
          sessionId: chat.chatId,
          liveSessionId: chat.liveSessionId,
          title: chat.title,
          lastActiveAt: chat.lastActiveAt,
          automation: chat.origin === 'automation',
          status:
            chat.live === 'replying' || chatRunningCount(chat) > 0
              ? 'working'
              : chat.unread ||
                  chat.unseen ||
                  chat.live === 'needs-you' ||
                  chatWaitingCount(chat) > 0
                ? 'ready'
                : undefined
        })),
    [botKey, chats]
  )
}

export function useCalmNativeTab(
  bot: CalmBot | undefined,
  chat: CalmChatRef | undefined,
  liveSessionId: string | undefined
): string | null {
  return useAppStore((state) => {
    if (
      !bot ||
      !chat ||
      state.activeView !== 'terminal' ||
      state.activeWorktreeId !== folderWorkspaceKey(bot.folderWorkspaceId)
    ) {
      return null
    }
    const tab = selectFocusedChatTab(state, state.activeWorktreeId)
    if (!tab || (tab.entityId !== chat.sessionId && tab.entityId !== liveSessionId)) {
      return null
    }
    return structuredAgentSessionOwnerForTab(state, tab) === bot.hostId ? tab.id : null
  })
}

export function openCalmChat(bot: CalmBot, chat: CalmChatRef): void {
  openBotSession(bot, chat.sessionId)
}

export async function createCalmChat(bot: CalmBot): Promise<CalmChatRef | null> {
  try {
    const sessionId = await startBotSession(bot, {})
    return { botKey: calmBotKey(bot), sessionId, title: translate('calm.newChat', 'New chat') }
  } catch (error) {
    toast.error(botErrorMessage(error))
    return null
  }
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  calmBotKey,
  calmChatKey,
  createCalmChat,
  openCalmChat,
  useCalmBotChats,
  useCalmBots,
  useCalmNativeTab,
  type CalmBot,
  type CalmChat,
  type CalmChatRef
} from './orca-adapter'
import { activateCalmTab, useCalmPreferences } from './cockpit-preferences'
import { useCalmToggleShortcut } from './CalmModeSwitch'

type Cockpit = {
  bots: readonly CalmBot[]
  chats: readonly CalmChat[]
  chatByKey: ReadonlyMap<string, CalmChat>
  botByKey: ReadonlyMap<string, CalmBot>
  selectedBot: CalmBot | undefined
  activeChat: CalmChatRef | undefined
  nativeTabId: string | null
  creating: boolean
  openChat(chat: CalmChatRef): void
  selectBot(bot: CalmBot): void
  newChat(): void
  showUpdates(): void
  closeTab(key: string): void
}

const CockpitContext = createContext<Cockpit | null>(null)

export function useCalmCockpit(): Cockpit | null {
  return useContext(CockpitContext)
}

const NativeTabContext = createContext<string | null | undefined>(undefined)

export function useCalmNativeTabId(): string | null | undefined {
  return useContext(NativeTabContext)
}

function BotChatsReader({
  bot,
  publish
}: {
  bot: CalmBot
  publish: React.Dispatch<React.SetStateAction<ReadonlyMap<string, readonly CalmChat[]>>>
}): null {
  const chats = useCalmBotChats(bot)
  const key = calmBotKey(bot)
  useEffect(() => {
    publish((previous) => new Map(previous).set(key, chats))
  }, [chats, key, publish])
  useEffect(
    () => () => {
      publish((previous) => {
        const remaining = new Map(previous)
        remaining.delete(key)
        return remaining
      })
    },
    [key, publish]
  )
  return null
}

export function CalmCockpitProvider({
  children
}: {
  children: React.ReactNode
}): React.JSX.Element {
  useCalmToggleShortcut()
  const { mode, tabs, selectedBotKey, activeKey } = useCalmPreferences()
  const calm = mode === 'calm'
  const bots = useCalmBots(calm)
  const [chatsByBot, setChatsByBot] = useState<ReadonlyMap<string, readonly CalmChat[]>>(new Map())
  const [creating, setCreating] = useState(false)
  const pendingCreation = useRef(false)
  const navigation = useRef(0)
  const lastOpened = useRef<string | null>(null)

  const botByKey = useMemo(() => new Map(bots.map((bot) => [calmBotKey(bot), bot])), [bots])
  const chats = useMemo(
    () =>
      [...botByKey.keys()]
        .flatMap((key) => chatsByBot.get(key) ?? [])
        .sort((a, b) => b.lastActiveAt - a.lastActiveAt),
    [botByKey, chatsByBot]
  )
  const chatByKey = useMemo(() => new Map(chats.map((chat) => [calmChatKey(chat), chat])), [chats])
  const selectedBot = (selectedBotKey && botByKey.get(selectedBotKey)) || bots[0]
  const savedTab = tabs.find((tab) => calmChatKey(tab) === activeKey)
  const activeChat = (activeKey && chatByKey.get(activeKey)) || savedTab
  const activeBot = activeChat && botByKey.get(activeChat.botKey)
  const liveSessionId = activeKey ? chatByKey.get(activeKey)?.liveSessionId : undefined
  const nativeTabId = useCalmNativeTab(calm ? activeBot : undefined, activeChat, liveSessionId)

  useEffect(() => {
    if (!calm || !activeKey) {
      lastOpened.current = null
      return
    }
    if (activeBot && activeChat && lastOpened.current !== activeKey) {
      lastOpened.current = activeKey
      if (!nativeTabId) {
        openCalmChat(activeBot, activeChat)
      }
    }
  }, [activeBot, activeChat, activeKey, calm, nativeTabId])

  useEffect(() => {
    navigation.current += 1
  }, [mode])

  const openChat = useCallback(
    (chat: CalmChatRef): void => {
      const bot = botByKey.get(chat.botKey)
      if (!bot) {
        return
      }
      navigation.current += 1
      lastOpened.current = calmChatKey(chat)
      activateCalmTab(chat)
      openCalmChat(bot, chat)
    },
    [botByKey]
  )

  const showUpdates = useCallback((): void => {
    navigation.current += 1
    useCalmPreferences.setState({ activeKey: null })
  }, [])

  const selectBot = useCallback(
    (bot: CalmBot): void => {
      const key = calmBotKey(bot)
      const conversations = (chatsByBot.get(key) ?? []).filter((chat) => !chat.automation)
      const chat =
        conversations.find((entry) => entry.sessionId === bot.chatSessionId) ?? conversations[0]
      if (chat) {
        openChat(chat)
        return
      }
      showUpdates()
      useCalmPreferences.setState({ selectedBotKey: key })
    },
    [chatsByBot, openChat, showUpdates]
  )

  const newChat = useCallback(async (): Promise<void> => {
    if (!selectedBot || pendingCreation.current) {
      return
    }
    pendingCreation.current = true
    setCreating(true)
    const turn = ++navigation.current
    await createCalmChat(selectedBot)
      .then((chat) => {
        if (chat) {
          const activate =
            turn === navigation.current && useCalmPreferences.getState().mode === 'calm'
          if (activate) {
            openChat(chat)
          } else {
            activateCalmTab(chat, false)
          }
        }
      })
      .finally(() => {
        pendingCreation.current = false
        setCreating(false)
      })
  }, [openChat, selectedBot])

  const closeTab = useCallback(
    (key: string): void => {
      const current = useCalmPreferences.getState()
      if (current.tabs.find((tab) => calmChatKey(tab) === key)?.pinned) {
        return
      }
      useCalmPreferences.setState({ tabs: current.tabs.filter((tab) => calmChatKey(tab) !== key) })
      if (current.activeKey === key) {
        showUpdates()
      }
    },
    [showUpdates]
  )

  const cockpit = useMemo<Cockpit | null>(
    () =>
      calm
        ? {
            bots,
            chats,
            chatByKey,
            botByKey,
            selectedBot,
            activeChat,
            nativeTabId,
            creating,
            openChat,
            selectBot,
            newChat: () => void newChat(),
            showUpdates,
            closeTab
          }
        : null,
    [
      calm,
      bots,
      chats,
      chatByKey,
      botByKey,
      selectedBot,
      activeChat,
      nativeTabId,
      creating,
      openChat,
      selectBot,
      newChat,
      showUpdates,
      closeTab
    ]
  )

  return (
    <CockpitContext value={cockpit}>
      {calm &&
        bots.map((bot) => (
          <BotChatsReader key={calmBotKey(bot)} bot={bot} publish={setChatsByBot} />
        ))}
      <NativeTabContext value={calm ? nativeTabId : undefined}>{children}</NativeTabContext>
    </CockpitContext>
  )
}

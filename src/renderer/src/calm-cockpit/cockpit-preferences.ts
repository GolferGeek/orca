import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { calmChatKey, type CalmChatRef } from './orca-adapter'

export type CalmTab = CalmChatRef & { pinned: boolean }
export type CalmGroup = { id: string; name: string }
type Preferences = {
  mode: 'calm' | 'regular'
  tabs: CalmTab[]
  activeKey: string | null
  selectedBotKey: string | null
  groups: CalmGroup[]
  assignments: Record<string, string>
}

export const useCalmPreferences = create<Preferences>()(
  persist<Preferences>(
    () => ({
      mode: 'calm',
      tabs: [],
      activeKey: null,
      selectedBotKey: null,
      groups: [
        { id: 'personal', name: 'Personal' },
        { id: 'coding', name: 'Coding Adventures' }
      ],
      assignments: {}
    }),
    { name: 'orca.calm-cockpit.v1', storage: createJSONStorage(() => localStorage) }
  )
)

export function activateCalmTab(chat: CalmChatRef, activate = true): void {
  const key = calmChatKey(chat)
  useCalmPreferences.setState((state) => ({
    tabs: state.tabs.some((tab) => calmChatKey(tab) === key)
      ? state.tabs
      : [...state.tabs, { ...chat, pinned: false }],
    ...(activate ? { activeKey: key, selectedBotKey: chat.botKey } : {})
  }))
}

export function toggleCalmPin(key: string): void {
  useCalmPreferences.setState((state) => ({
    tabs: state.tabs.map((tab) =>
      calmChatKey(tab) === key ? { ...tab, pinned: !tab.pinned } : tab
    )
  }))
}

export function saveCalmGroup(botKey: string, group: CalmGroup): void {
  useCalmPreferences.setState((state) => ({
    groups: state.groups.some(({ id }) => id === group.id)
      ? state.groups.map((entry) => (entry.id === group.id ? group : entry))
      : [...state.groups, group],
    assignments: { ...state.assignments, [botKey]: group.id }
  }))
}

import { useTranslate } from '@/i18n/use-translate'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { ShortcutKeyCombo } from '@/components/ui/ShortcutKeyCombo'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { isMac } from '@/app-shell/chrome/app-window-chrome'
import { isImeOwnedKeyboardEvent } from '@/lib/text-input/ime/ime-composition-keyboard-event'
import { addAppKeyListener, removeAppKeyListener } from '@/lib/keyboard/app-keyboard-router'
import { useCalmPreferences } from './cockpit-preferences'

function toggleMode(): void {
  useCalmPreferences.setState(({ mode }) => ({ mode: mode === 'calm' ? 'regular' : 'calm' }))
}

export function useCalmToggleShortcut(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const mod = isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey
      if (
        !mod ||
        !event.shiftKey ||
        event.altKey ||
        event.key.toLowerCase() !== 'e' ||
        isImeOwnedKeyboardEvent(event) ||
        event.defaultPrevented
      ) {
        return
      }
      event.preventDefault()
      event.stopImmediatePropagation()
      if (!event.repeat) {
        toggleMode()
      }
    }
    addAppKeyListener('keydown', onKeyDown, { first: true })
    return () => removeAppKeyListener('keydown', onKeyDown)
  }, [])
}

export function CalmModeSwitch(): React.JSX.Element {
  const t = useTranslate()
  const mode = useCalmPreferences((state) => state.mode)
  const calm = mode === 'calm'
  const switchLabel = calm
    ? t('calm.switchRegular', 'Switch to Regular Orca')
    : t('calm.switchCalm', 'Switch to Calm Cockpit')
  return (
    <div data-calm-no-drag="" className="flex shrink-0 items-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            size="pill"
            variant="outline"
            aria-pressed={calm}
            aria-label={switchLabel}
            aria-keyshortcuts={isMac ? 'Meta+Shift+E' : 'Control+Shift+E'}
            onClick={toggleMode}
          >
            {calm ? t('calm.mode', 'Calm Cockpit') : t('calm.regularMode', 'Regular Orca')}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {switchLabel}{' '}
          <ShortcutKeyCombo
            keys={isMac ? ['⌘', '⇧', 'E'] : ['Ctrl', 'Shift', 'E']}
            size="compact"
          />
        </TooltipContent>
      </Tooltip>
    </div>
  )
}

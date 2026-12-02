import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { CalmStatus } from './orca-adapter'

export function CalmAvatar({ name }: { name: string }): React.JSX.Element {
  return (
    <span
      aria-hidden
      className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-medium text-muted-foreground"
    >
      {Array.from(name.trim())[0]?.toLocaleUpperCase() || '?'}
    </span>
  )
}

export function CalmStatusDot({
  status
}: {
  status: CalmStatus | undefined
}): React.JSX.Element | null {
  const t = useTranslate()
  const label = status === 'working' ? t('calm.working', 'Working') : t('calm.ready', 'Ready')
  if (!status) {
    return null
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={label}
          className={
            status === 'working'
              ? 'size-2 shrink-0 rounded-full bg-status-success motion-safe:animate-pulse'
              : 'size-2 shrink-0 rounded-full bg-status-warning'
          }
        />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function CalmIconButton({
  label,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { label: string }): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" aria-label={label} variant="ghost-inset" size="icon-sm" {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

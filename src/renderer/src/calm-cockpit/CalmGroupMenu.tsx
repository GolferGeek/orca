import { useTranslate } from '@/i18n/use-translate'
import { createNonSecureContextUuid } from '../../../shared/identifiers/non-secure-context-uuid'
import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { saveCalmGroup, useCalmPreferences, type CalmGroup } from './cockpit-preferences'

export function CalmGroupMenu({
  botKey,
  botName,
  currentGroup
}: {
  botKey: string
  botName: string
  currentGroup: CalmGroup
}): React.JSX.Element {
  const t = useTranslate()
  const groups = useCalmPreferences((state) => state.groups)
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState<'new' | 'rename' | null>(null)
  const [name, setName] = useState('')
  const cleanName = name.trim()

  function save(group: CalmGroup): void {
    saveCalmGroup(botKey, group)
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setEdit(null)
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost-inset"
          size="icon-sm"
          aria-label={t('calm.groupsFor', 'Groups for {{name}}', { name: botName })}
        >
          <Ellipsis />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56">
        {edit ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (cleanName) {
                save({
                  id: edit === 'rename' ? currentGroup.id : createNonSecureContextUuid(),
                  name: cleanName
                })
              }
            }}
          >
            <label className="text-xs text-muted-foreground">
              {t('calm.groupName', 'Group name')}
              <Input
                value={name}
                maxLength={60}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <div className="flex justify-end gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEdit(null)}>
                {t('calm.cancel', 'Cancel')}
              </Button>
              <Button type="submit" size="sm" disabled={!cleanName}>
                {t('calm.save', 'Save')}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
              {t('calm.moveGroup', 'Move to group')}
            </p>
            {groups.map((group) => (
              <Button
                key={group.id}
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                disabled={group.id === currentGroup.id}
                onClick={() => save(group)}
              >
                <span className="truncate">{group.name}</span>
              </Button>
            ))}
            <div className="mt-1 border-t border-border pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  setName('')
                  setEdit('new')
                }}
              >
                {t('calm.createGroup', 'Create group')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  setName(currentGroup.name)
                  setEdit('rename')
                }}
              >
                {t('calm.renameGroup', 'Rename current group')}
              </Button>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}

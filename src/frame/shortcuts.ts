/**
 * The viewer's phone shortcuts (LANE-UILOOK): up to `max` keys in the dock, any number behind the + button.
 * Pure, so an app can keep the value wherever it keeps the rest of the viewer's layout. A key is in at most one
 * of the two places.
 */
export interface Shortcuts {
  dock: string[]
  behind: string[]
}

export type ShortcutEdit =
  | { type: 'add'; key: string }
  | { type: 'remove'; key: string }
  /** From behind + into the dock; nothing happens while the dock is full. */
  | { type: 'dock'; key: string }
  /** Out of the dock, to the front of those behind +. */
  | { type: 'undock'; key: string }
  | { type: 'earlier'; key: string }

export const DOCK_MAX = 3

export function editShortcuts(value: Shortcuts, edit: ShortcutEdit, max: number = DOCK_MAX): Shortcuts {
  const { key } = edit
  const dock = value.dock.filter((k) => k !== key)
  const behind = value.behind.filter((k) => k !== key)
  switch (edit.type) {
    case 'remove':
      return { dock, behind }
    case 'add':
      return value.dock.includes(key) ? value : { dock, behind: [...behind, key] }
    case 'dock':
      return value.dock.includes(key) || value.dock.length >= max ? value : { dock: [...dock, key], behind }
    case 'undock':
      return value.dock.includes(key) ? { dock, behind: [key, ...behind] } : value
    case 'earlier': {
      const i = value.dock.indexOf(key)
      if (i < 1) return value
      const next = [...value.dock]
      next[i - 1] = key
      next[i] = value.dock[i - 1]
      return { dock: next, behind: value.behind }
    }
  }
}

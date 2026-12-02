/**
 * The words and lamp of every non-ready state (design `_Part State`,
 * DESIGN_CONTRACTS §17.1). `ViewState` draws them for a data region and
 * `PageAnswer` says them as a page's answer, so both read the same table.
 */
export type ViewStateKind = 'loading' | 'failed' | 'stale' | 'empty' | 'filtered' | 'signedout' | 'notwired'

export const VIEW_STATE_KINDS: Record<ViewStateKind, { lamp: 'red' | 'yellow' | 'gray'; title: string; action: string }> = {
  loading: { lamp: 'gray', title: 'Loading', action: '' },
  failed: { lamp: 'red', title: 'Couldn’t load', action: 'Retry' },
  stale: { lamp: 'yellow', title: 'Couldn’t refresh', action: 'Retry' },
  empty: { lamp: 'gray', title: 'Nothing here yet', action: '' },
  filtered: { lamp: 'gray', title: 'No rows match these filters', action: 'Clear filters' },
  signedout: { lamp: 'gray', title: 'Research user not set', action: 'Set user' },
  notwired: { lamp: 'gray', title: 'Not wired yet', action: '' },
}

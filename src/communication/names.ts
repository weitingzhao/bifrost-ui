/**
 * The name shown for a member nobody named (its label is its raw id): a session id becomes "Session" and its first
 * eight characters, a `seat:` id its seat name; anything else stays as it is. The full id stays on the member.
 */
export function shortName(id: string): string {
  const session = /^thread:(?:local_)?([0-9a-f]{8})[0-9a-f-]*$/i.exec(id)
  if (session) return 'Session ' + session[1]
  if (id.startsWith('seat:') && id.length > 5) return id.slice(5)
  return id
}

/** The tool a session runs in, as people call it (the roster's harness word otherwise; a person has none). */
export const toolName = (t?: string) => t === 'claude' ? 'Claude Code' : t === 'codex' ? 'Codex' : t === 'human' ? 'None (a person)' : t || ''

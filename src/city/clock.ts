/** The operator's clock: written times read America/Chicago with the zone's own abbreviation (Dec 2, 09:40 CST). */
export function operatorTime(at: string | null | undefined, opts: { seconds?: boolean } = {}): string {
  if (!at) return ''
  const t = new Date(at)
  if (Number.isNaN(t.getTime())) return at
  return t.toLocaleString('en-US', {
    timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    ...(opts.seconds ? { second: '2-digit' } : {}), hourCycle: 'h23', timeZoneName: 'short',
  })
}

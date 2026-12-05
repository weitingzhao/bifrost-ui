import {
  CompareBars,
  FlowRiver,
  MetricGrid,
  MetricTile,
  PlanRow,
  PlanRows,
  ReadingRow,
  ReadingRows,
  Section,
  SectionPage,
  SegmentControl,
  StepGroup,
  StepGroups,
  StopLines,
  Verdict,
  WeekLines,
  type DayValue,
} from '@bifrost/ui'
import { useState } from 'react'

/*
 * The reading parts (LANE-FACE1-CIPAGE) put together as the CI progress page. The numbers are a get_brief read of
 * Dec 5, 2:23 AM CT, copied once for this preview; a page takes them from the readout, never from here.
 */

const F = 'few' as const
const N = null
const min = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`)
const week = (v: readonly DayValue[]) => ({ before: v.slice(0, 7), now: v.slice(7) })

const trend = {
  success: {
    platform: [96.9, 93.7, 96.4, 95.3, 97.0, 83.3, F, F, F, 95.3, 94.3, 90.9, 94.8, 93.6],
    infra: [98.5, 98.0, 98.1, 100.0, 99.0, N, N, N, N, 91.8, 94.5, 96.3, 87.9, 99.2],
    frontend: [100.0, 100.0, 100.0, 100.0, 100.0, F, N, N, N, 100.0, 94.1, 100.0, 100.0, 100.0],
    engine: [N, N, 100.0, 100.0, 100.0, N, N, N, N, F, 100.0, 98.3, 100.0, 100.0],
  },
  time: {
    platform: [118, 145, 201, 150, 210, F, F, F, F, 208, 233, 300, 247, 169],
    infra: [209, 210, 209, 188, 233, N, N, N, N, 238, 259, 363, 288, 158],
    frontend: [F, 196, 203, 198, 230, F, N, N, N, 299, 213, 347, 288, 177],
    engine: [N, N, F, 24, 21, N, N, N, N, F, 27, 36, 34, 32],
  },
  fail: {
    platform: [6, 17, 17, 9, 6, 1, N, N, N, 13, 17, 75, 31, 20],
    infra: [2, 2, 3, N, 2, N, N, N, N, 19, 9, 13, 42, 2],
  },
  queue: [N, N, N, N, N, 4, F, N, N, 29, 25, 24, 8, 5],
} satisfies Record<string, unknown>

const pipelines = [
  { name: 'platform', runs: 2927, ok: 93.4, ok0: 95.9, p50: 241, p500: 167, q: '10s', most: 'test-console 87' },
  { name: 'infra', runs: 1355, ok: 93.7, ok0: 98.7, p50: 283, p500: 213, q: '0s', most: 'check 81' },
  { name: 'frontend', runs: 195, ok: 99.5, ok0: 100, p50: 298, p500: 202, q: '4s', most: 'lint-build 1' },
  { name: 'engine', runs: 101, ok: 99.0, ok0: 100, p50: 34, p500: 24, q: '0s', most: 'test 1' },
  { name: 'python', runs: 12, ok: 91.7, ok0: 91.7, p50: 216, p500: 153, q: 'too few', most: 'lint-test 1' },
]

const failures = {
  platform: [
    { key: 'tc', name: 'test-console', now: 87, before: 28 },
    {
      key: 'ta',
      name: 'test-api',
      now: 54,
      before: 14,
      defaultOpen: true,
      tests: [
        { name: 'TestAssemblyOnlyShrinks', now: 26, before: 1 },
        { name: 'TestNoNewNameIsExportedForAnotherPackagesTests', now: 24, before: 4 },
        { name: 'TestLedgerTablesAreReadThroughTheirPackages', now: 11, before: null },
        { name: 'TestEveryPackageHasARow', now: 2, before: null },
      ],
    },
    { key: 'to', name: 'timed out', now: 8, before: 10 },
    { key: 'ch', name: 'code-health', now: 7, before: 4 },
    { key: 'st', name: 'test-api-store', now: 1, before: null },
  ],
  infra: [
    { key: 'c', name: 'check', now: 81, before: 9 },
    { key: 't', name: 'timed out', now: 4, before: null },
  ],
  engine: [{ key: 't', name: 'test', now: 1, before: null }],
  frontend: [{ key: 'l', name: 'lint-build', now: 1, before: null }],
  python: [{ key: 'l', name: 'lint-test', now: 1, before: null }],
}

const META = { tiles: 'platform · Nov 28 – Dec 4 against Nov 21 – 27', worse: 'this week against the week before' }
const href = (only: string) => `?only=${only}`

function Tiles({ topic }: { topic?: string }) {
  const ok = week(trend.success.platform)
  const time = week(trend.time.platform)
  const q = week(trend.queue)
  const fail = week(trend.fail.platform)
  return (
    <Section id="tiles" title="At a glance" topic={topic} meta={META.tiles} info="The busiest pipeline until the readout has a row for all of them." aloneHref={href('tiles')}>
      <Verdict tone="worse" detail="infra check: 81 failed runs, was 9 · platform test-console: 87, was 28">
        <b>Success fell on four of five pipelines</b> this week.
      </Verdict>
      <MetricGrid count={4}>
        <MetricTile label="Success" value="93.4%" delta={{ text: '−2.5 pts from 95.9%', short: '−2.5 pts', tone: 'worse' }} sub="platform, 2,927 runs" shortSub="platform" spark={{ ...ok, floor: 80, label: 'Success by day', caption: 'by day, last week dashed' }} />
        <MetricTile label="Run time" value="4m 1s" delta={{ text: '+1m 14s from 2m 47s', short: '+1m 14s', tone: 'worse' }} sub="platform, median" shortSub="platform" spark={{ ...time, label: 'Median run time by day', caption: 'by day, last week dashed' }} />
        <MetricTile label="Queue" value="10s" delta={{ text: 'no week before to compare', short: 'no week before' }} sub="platform, median wait" shortSub="platform" spark={{ ...q, label: 'Queue by day', caption: 'a ring: too few runs that day' }} />
        <MetricTile label="Failed steps" value="157" tone="bad" delta={{ text: '+101 from 56', short: '+101', tone: 'bad' }} sub="platform" spark={{ ...fail, label: 'Failed steps by day', caption: 'by day, last week dashed' }} />
      </MetricGrid>
    </Section>
  )
}

function Worse({ topic, top = 6 }: { topic?: string; top?: number }) {
  const items = [
    { key: '1', where: 'infra', name: 'check', now: 81, before: 9 },
    { key: '2', where: 'platform', name: 'test-console', now: 87, before: 28 },
    { key: '3', where: 'platform', name: 'test-api', now: 54, before: 14 },
    { key: '4', where: 'test-api', name: 'TestAssemblyOnlyShrinks', now: 26, before: 1 },
    { key: '5', where: 'test-api', name: 'TestNoNewNameIsExportedForAnotherPackagesTests', now: 24, before: 4 },
    { key: '6', where: 'test-api', name: 'TestLedgerTablesAreReadThroughTheirPackages', now: 11, before: null },
  ].slice(0, top)
  return (
    <Section id="worse" title="Got worse" topic={topic} meta={META.worse} info="Failed runs of a step or test, this week and the week before." aloneHref={href('worse')}>
      <CompareBars items={items} more={{ count: 16 + 6 - items.length, href: '#sec-failures' }} />
    </Section>
  )
}

function Pipelines() {
  const max = Math.max(...pipelines.map((p) => p.runs))
  const pts = (a: number, b: number) => (a === b ? '±0' : `${a > b ? '+' : '−'}${Math.abs(a - b).toFixed(1)}`)
  return (
    <Section id="pipelines" title="Pipelines" meta="7 days, one row each; tap for the failed steps" aloneHref={href('pipelines')}>
      <ReadingRows
        nameLabel="Pipeline"
        columns={[
          { key: 'runs', label: 'Runs', width: 'minmax(110px, 1fr)', start: true },
          { key: 'ok', label: 'Success', width: '118px' },
          { key: 'p50', label: 'Median', width: '128px' },
          { key: 'q', label: 'Queue', width: '72px' },
        ]}
      >
        {pipelines.map((p) => (
          <ReadingRow
            key={p.name}
            name={p.name}
            sub={`most: ${p.most}`}
            worse={p.ok < p.ok0 || p.p50 > p.p500}
            detail={p.name === 'platform' ? 'test-console 87 · test-api 54 · timed out 8 · code-health 7 · test-api-store 1' : undefined}
            cells={[
              { key: 'runs', value: p.runs.toLocaleString('en-US'), share: p.runs / max, label: 'runs' },
              { key: 'ok', value: `${p.ok}%`, delta: pts(p.ok, p.ok0), deltaTone: p.ok < p.ok0 ? 'worse' : 'quiet', label: 'success' },
              { key: 'p50', value: min(p.p50), delta: `+${min(p.p50 - p.p500)}`, deltaTone: 'worse', label: 'median' },
              { key: 'q', value: p.q, label: 'queue' },
            ]}
          />
        ))}
      </ReadingRows>
    </Section>
  )
}

function Trend() {
  const [metric, setMetric] = useState<'success' | 'time' | 'fail'>('success')
  const sets = trend[metric] as Record<string, DayValue[]>
  const fmt = metric === 'success' ? (v: number) => `${Math.round(v)}%` : metric === 'time' ? min : String
  return (
    <Section
      id="trend"
      title="By day"
      meta="this week solid, last week dashed · a ring: too few runs · a gap: no record"
      aloneHref={href('trend')}
      tools={
        <SegmentControl
          value={metric}
          onChange={(v) => setMetric(v as typeof metric)}
          options={[
            { value: 'success', label: 'Success' },
            { value: 'time', label: 'Run time' },
            { value: 'fail', label: 'Failures' },
          ]}
          ariaLabel="What the small charts show"
        />
      }
    >
      <WeekLines
        label={metric}
        floor={metric === 'success' ? 80 : undefined}
        format={fmt}
        ticks={['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu']}
        series={Object.entries(sets).map(([k, v]) => ({ key: k, name: k, values: v, summary: <b>{typeof v[13] === 'number' ? fmt(v[13]) : '–'}</b> }))}
      />
    </Section>
  )
}

function Flow() {
  return (
    <Section id="flow" title="Merge flow" meta="17 behind main · 8 of 27 places run main · waiting longest: bifrost-ui on trade-prod, 11d" aloneHref={href('flow')}>
      <FlowRiver
        stops={[
          { key: 'ready', name: 'ready', value: null, note: ' no readout counts the ready branches yet' },
          { key: 'main', name: 'main', value: 17, tone: 'warn', note: ' commits not yet everywhere', arrived: { label: 'in this week', value: null } },
          { key: 'stg', name: 'STG', value: '4 of 9', note: ' places run main', arrived: { label: 'reached', value: null } },
          { key: 'prod', name: 'PROD', value: '4 of 18', note: ' places run main', arrived: { label: 'reached', value: null } },
        ]}
      />
      <StopLines
        lines={[
          { key: '1', name: 'bifrost-ui', at: 'main → PROD', reading: '200+ behind · 11d' },
          { key: '2', name: 'bifrost-ui', at: 'main → STG', reading: '200+ behind · 11d' },
          { key: '3', name: 'bifrost-trade-core', at: 'main → PROD', reading: '2 behind · 9d' },
          { key: '4', name: 'bifrost-trade-api', at: 'main → PROD', reading: '2 behind · 9d' },
          { key: '5', name: 'bifrost-trade-frontend', at: 'main → PROD', reading: '3 behind · 9d' },
          { key: '6', name: 'bifrost-research', at: 'main → PROD', reading: '1 behind · 39h' },
        ]}
      />
    </Section>
  )
}

function Failures() {
  return (
    <Section id="failures" title="Where it fails" meta="failed runs by step, 7 days; tests under their step" aloneHref={href('failures')}>
      <StepGroups>
        {Object.entries(failures).map(([k, steps]) => (
          <StepGroup key={k} name={k} steps={steps} scale={87} />
        ))}
      </StepGroups>
    </Section>
  )
}

const GRID = `
[data-ci-wrap]{container-type:inline-size}[data-ci-page]{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
@container (min-width:1100px){[data-ci-page]{grid-template-columns:7fr 5fr}[data-ci-page]>[data-wide]{grid-column:1/-1}}
`

/** The whole page: six sections; `only` shows one alone under a small page head. */
export const CiPage = ({ only }: { only?: string }) => {
  const parts: Record<string, React.ReactNode> = {
    tiles: <Tiles />,
    worse: <Worse />,
    pipelines: <Pipelines />,
    trend: <Trend />,
    flow: <Flow />,
    failures: <Failures />,
  }
  const names: Record<string, string> = { tiles: 'At a glance', worse: 'Got worse', pipelines: 'Pipelines', trend: 'By day', flow: 'Merge flow', failures: 'Where it fails' }
  if (only && parts[only]) {
    return (
      <SectionPage topic="CI" title={names[only]} read="Dec 5, 2:23 AM CT" wholeHref="?">
        {parts[only]}
      </SectionPage>
    )
  }
  return (
    <div data-ci-wrap=""><div data-ci-page="">
      <style>{GRID}</style>
      <div data-wide="">{parts.tiles}</div>
      {parts.pipelines}
      {parts.worse}
      <div data-wide="">{parts.trend}</div>
      <div data-wide="">{parts.flow}</div>
      <div data-wide="">{parts.failures}</div>
    </div></div>
  )
}

/** Sections from two topics on one page: each names its topic before its own name. */
export const Mixed = () => (
  <div data-ci-wrap=""><div data-ci-page="">
    <style>{GRID}</style>
    <div data-wide="">
      <Tiles topic="CI" />
    </div>
    <Section id="waiting" title="Waiting" topic="Plan · CI line" meta="3 items wait on something outside the line">
      <PlanRows>
        <PlanRow state="waiting" name="bifrost-build-operator-plane: signed darwin/arm64 build for the Mac minis" id="LANE-CI-OPPLANE" stuck="card #865 executed" progress={{ done: 2, total: 3 }} />
        <PlanRow state="waiting" name="Pipeline facts live on the Pipelines, not in hand-copied platform tables" id="scan item 30" stuck="Owner card, no number written" progress={null} />
        <PlanRow state="waiting" name="Withdrawal measured (TD-589)" id="TD-589" stuck="the regret survey" progress={{ done: 1, total: 1 }} />
      </PlanRows>
    </Section>
    <Worse topic="CI" top={4} />
  </div></div>
)

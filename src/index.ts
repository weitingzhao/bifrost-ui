export { cn } from './lib/cn'

// ── Layout ──────────────────────────────────────────────────────────────

export { PageShell, type PageShellProps, type PageShellPadding } from './layout/PageShell'
export {
  PageHeader,
  type PageHeaderProps,
  type PageHeaderTitleSize,
} from './layout/PageHeader'
export {
  PageHead,
  PageHeadAction,
  type PageHeadProps,
  type PageHeadTab,
  type PageHeadActionProps,
} from './layout/PageHead'
export { SectionBand } from './layout/SectionBand'
export { PanelHead } from './layout/PanelHead'
// design-keep: the Console's page content container (layout rules v0 §4.2); added before the Console wraps its pages in it
export { PageBody, type PageBodyProps } from './layout/PageBody'
// design-keep: the Console's L0 page answer (layout rules v0 §4.1); added before the Console adopts it in place of its verdict strips
export {
  PageAnswer,
  type PageAnswerProps,
  type PageAnswerAction,
  type PageAnswerCause,
  type PageAnswerStatus,
  type PageAnswerView,
} from './layout/PageAnswer'

// ── Layout layer (0.15.0; its own entry is @bifrost/ui/layout) ──────────

// design-keep: the layout layer of Trade design Rev .174 (A1 · B1 · B3 · B4 · B9 · B12), re-exported at the root for consumers whose bundler alias maps only @bifrost/ui; Trade and Ops adopt it in the Rev .174 D migration, and Trade src/components/dsLayoutKit.test.tsx pins its behaviour
export {
  LayoutProvider,
  useLayout,
  useLayoutProvided,
  useDocksAt,
  widthTier,
  heightTier,
  dockOf,
  docksAt,
  PAGE_FLOOR,
  inputOf,
  readLayoutAttrs,
  LAYOUT_EVENT,
  DEFAULT_LAYOUT,
  BottomSheet,
  SheetGrip,
  sheetRelease,
  SHEET_DRAG_UP_PX,
  SHEET_DRAG_DOWN_PX,
  DetailPane,
  TabBar,
  useDockStepAside,
  dockStep,
  ensureKeepRule,
  keepRule,
  LONG_PRESS_MS,
  LONG_PRESS_SLOP_PX,
  type Layout,
  type WidthTier,
  type HeightTier,
  type InputMode,
  type BottomSheetAction,
  type TabBarItem,
} from './adaptive'

// design-keep: brand marks. Neither app imports them; Design previews and
// componentSrcMap do, and the design agent needs the .d.ts
// (.design-sync/NOTES.md, .design-sync/config.json).
export { BifrostLogoMark, BifrostLogoFull } from './branding/BifrostLogo'
// design-keep: vendor marks and model names for the Console's Crew rows and name plates
export { ModelMark, ModelTag, type ModelMarkProps, type ModelTagProps } from './branding/ModelMark'
// design-keep: the id-to-vendor and model-name rules the Console's rows read
export { modelVendor, modelName, MODEL_VENDOR_LABEL, type ModelVendor } from './branding/modelVendors'

export type {
  ShellNavGroup,
  ShellNavSubGroup,
  ShellNavItem,
  IconComponent,
} from './shell/types'
export { getAllNavItems } from './shell/types'
export { ShellNavSidebar, type ShellNavLinkRenderProps } from './shell/ShellNavSidebar'
export { shellNavFilterIndex, shellNavFilterMatch, type ShellNavFilterEntry } from './shell/shellNavFilterModel'
export {
  shellNavMatchByPathPrefix,
  visibleUnderCaptions,
  captionsOf,
} from './shell/shellNavUtils'
export {
  shellNavSubItemButtonClassName,
  shellNavSubItemIconClass,
  shellNavItemSignalClass,
  shellNavItemSignalTitle,
  shellNavFlyoutItemClass,
  shellNavFlyoutItemBaseClass,
  shellNavCollapsedIconButtonClass,
} from './shell/shellNavClasses'

// ── Data-display primitives ─────────────────────────────────────────────

export { SegmentControl, IncludeExcludeToggle, type SegmentOption } from './data-display/SegmentControl'
export {
  segmentGroupClass,
  segmentButtonClass,
  SEGMENT_CTRL_ACTIVE,
  SEGMENT_CTRL_IDLE,
  DEFAULT_SEGMENT_SIZE,
  type SegmentControlSize,
} from './data-display/segmentClasses'
export { StatusLamp } from './data-display/StatusLamp'
// design-keep: the Console's one status chip and its word helper (layout rules v0 §4.8); added before the Console migrates its status pills to it
export { StatusChip, type StatusChipProps } from './data-display/StatusChip'
// design-keep: the four status words and the legacy-word mapping pages migrate through (layout rules v0 §4.8)
export { statusWordOf, STATUS_WORDS, type StatusWord, type StatusTone } from './data-display/statusWords'
export { HealthLamp, type HealthLampVariant } from './data-display/HealthLamp'
export { EmptyState } from './data-display/EmptyState'
export { ViewState, setViewStateReportHandler, type ViewStateKind } from './data-display/ViewState'
export { ToolbarClear } from './data-display/ToolbarClear'
export { IconActionButton } from './data-display/IconActionButton'
export { ConfirmDialog, type ConfirmDialogProps } from './data-display/ConfirmDialog'
export { DenseTag, DenseTagButton, type DenseTagVariant } from './data-display/DenseTag'
export { DENSE_TAG_SHELL } from './data-display/denseTagClasses'
// design-keep: the grouped form list, switch and pull-down of the Console's dark look (LANE-UILOOK); no app uses them until the Console adopts the look
export { FormGroup, FormRow, type FormGroupProps, type FormRowProps } from './data-display/FormGroup'
// design-keep: LANE-UILOOK, as above
export { Switch } from './ui/switch'
// design-keep: LANE-UILOOK, as above
export { SelectMenu, type SelectMenuProps, type SelectMenuOption } from './ui/select-menu'
// design-keep: LANE-UILOOK; the Signals page asked for it and takes it up with the look
export { Disclosure, type DisclosureProps } from './ui/disclosure'
// design-keep: LANE-UILOOK; the Agents page asked for it and takes it up with the look
export { SearchField, SearchEntry, type SearchFieldProps } from './ui/search-field'
// design-keep: LANE-UILOOK, the parts of the Console frame whose dark design is settled; the Console builds its frame on them
export {
  RoundButton,
  ButtonCluster,
  ScopeButton,
  FrameSidebar,
  FrameSection,
  AgentTile,
  SignalBars,
  AGENT_LEVEL_LOW,
  type AgentTileProps,
  type AgentRing,
  type SignalBarsProps,
  LiveRow,
  FramePane,
  PhoneDock,
  ShortcutGrid,
  ShortcutEditor,
  editShortcuts,
  DOCK_MAX,
  type RoundButtonProps,
  type ScopeButtonProps,
  type FrameSidebarProps,
  type FrameSectionProps,
  type LiveRowProps,
  type FramePaneProps,
  type PhoneDockProps,
  type ShortcutItem,
  type ShortcutEditorProps,
  type Shortcuts,
  type ShortcutEdit,
  type FrameTone,
  type FaceHue,
} from './frame'
export { NumberField } from './data-display/NumberField'
export { NUMERIC, stepValue } from './data-display/numberStep'
// design-keep: KPI row. No app imports these; the 0.5.0 Design preview and
// componentSrcMap pin both (.design-sync/NOTES.md, .design-sync/previews/KpiStrip.tsx).
export { KpiCard, KpiStrip } from './data-display/Kpi'
export {
  SegmentBar,
  MetricTile,
  MetricGrid,
  GoalRows,
  PlanRows,
  PlanRow,
  PlanChip,
  AgentNote,
  type PlanState,
  type Segment,
} from './data-display/Plan'
// design-keep: the rest of the plan parts (LANE-UILOOK): DayBars until the Console's daily chart takes it, InfoDot
// for a number outside a MetricTile, and the props of every part above.
export {
  InfoDot,
  DayBars,
  type SegmentBarProps,
  type InfoDotProps,
  type MetricTileProps,
  type DayBar,
  type DayColumn,
  type DaySeries,
  type DayBarsProps,
  type GoalReading,
  type PlanGoal,
  type GoalRowsProps,
  type PlanRowProps,
  type AgentNoteProps,
  type MetricDelta,
} from './data-display/Plan'
// design-keep: reading parts for the CI progress page (LANE-FACE1-CIPAGE); the Console takes them when it pins
// this version, and the plan page's sections move onto Section after it.
export {
  Section,
  SectionPage,
  Verdict,
  CompareBars,
  ReadingRows,
  ReadingRow,
  WeekLines,
  FlowRiver,
  StopLines,
  StepGroups,
  StepGroup,
  type SectionProps,
  type SectionPageProps,
  type CompareItem,
  type CompareBarsProps,
  type ReadingColumn,
  type ReadingCell,
  type ReadingRowsProps,
  type ReadingRowProps,
  type WeekSeries,
  type WeekLinesProps,
  type FlowStop,
  type StopLine,
  type FailedStep,
  type StepGroupProps,
} from './data-display/Readings'
// design-keep: the activity line under a plan row (LANE-FACE2-LIVE); the Console's plan page takes it when it pins
// this version.
export { Activity, type ActivityProps, type ActivityState } from './data-display/Activity'
// design-keep: how far a plan's work got through main, STG and PROD, and when each commit passed them
// (LANE-FACE2-STAGES); the Console's plan page takes them when it pins this version.
export {
  StageBars,
  DeliveryRhythm,
  type StageBar,
  type StageBarsProps,
  type StageKey,
  type RhythmRun,
  type RhythmRow,
  type RhythmState,
  type DeliveryRhythmProps,
} from './data-display/Delivery'
// design-keep: a line's rounds on one track, past, current and next (LANE-FACE2-ROUNDS); the Console's plan page takes
// it when it pins this version.
export { RoundTrack, type RoundCard, type RoundTrackProps, type RoundWhen } from './data-display/Rounds'
// design-keep: the week line inside MetricTile, also usable alone (LANE-FACE1-CIPAGE).
export { Spark, type SparkProps, type DayValue } from './data-display/Spark'
export { FilterBar } from './data-display/FilterBar'
export { InspectorPanel, InspectorField } from './data-display/InspectorPanel'
export { TokenSearchField, type SearchToken, type TokenSuggestion } from './data-display/TokenSearchField'
export { UndoToast } from './data-display/UndoToast'
export {
  FilterChip,
  FilterTray,
  FilterGroup,
  filterGroupState,
  nextGroupValue,
} from './data-display/FilterChip'
export {
  CalendarGrid,
  CalendarNav,
  type CalendarDayContext,
} from './data-display/CalendarGrid'
export { MiniMonth } from './data-display/MiniMonth'
export { TimeStrip } from './data-display/TimeStrip'
export {
  isoAddDays,
  isoDow,
  isWeekendIso,
  shiftIsoMonth,
  isoDaysBetween,
  formatDayLabel,
  formatMonthLabel,
  formatWeekLabel,
  formatRelativeDays,
  stripDates,
} from './lib/calendarDates'
// design-keep: scroll band under a toolbar. The Design preview and
// componentSrcMap pin it; neither app imports it
// (.design-sync/config.json, .design-sync/previews).
export { ScrollEdge } from './layout/ScrollEdge'
export {
  useStuckMarks,
  markStuck,
  isStuck,
  isHeadStuck,
  isScrolledX,
} from './layout/stuck'
export {
  DenseDataTable,
  DenseTableHeader,
  DenseTableBody,
  DenseTableHeadRow,
  DenseTableRow,
  DenseTableHead,
  DenseTableCell,
  DenseTableSubheadRow,
  DenseTableDetailRow,
} from './data-display/DenseTable'
export {
  DenseList,
  DenseListHead,
  DenseListRow,
} from './data-display/DenseList'
export {
  denseTable,
  denseTableCellPadding,
  denseTableNumCell,
  denseTableEntityCell,
  denseTableEntityLink,
} from './data-display/denseTableClasses'
export {
  CollapsibleGroup,
  CollapsibleGroupHeader,
  CollapsibleGroupTitle,
  CollapsibleGroupStats,
  CollapsibleGroupBody,
  CollapsibleChevron,
  CollapsibleBucketHeader,
  type CollapsibleGroupVariant,
} from './data-display/CollapsibleGroup'

// ── shadcn/ui primitives (shared between Trade & Platform) ──────────────

export { Button, buttonVariants } from './ui/button'
export { Input } from './ui/input'
export { Separator } from './ui/separator'
export { Skeleton } from './ui/skeleton'
export {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from './ui/collapsible'
export {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from './ui/popover'
export {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip'
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  sheetEnter,
} from './ui/dialog'
// design-keep: shadcn ContextMenu parts. No app imports them; each sub-export
// is a component the design agent needs a .d.ts for
// (.design-sync/NOTES.md "Discovery / grouping", componentSrcMap).
export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuPortal,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
} from './ui/context-menu'
// design-keep: SheetTrigger, SheetClose and SheetFooter have no app importer.
// Sheet* sub-exports stay public so the design agent keeps their .d.ts
// (.design-sync/NOTES.md "Discovery / grouping", componentSrcMap).
export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from './ui/sheet'
export {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from './ui/sidebar'

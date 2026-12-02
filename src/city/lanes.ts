export { DeliveryLanes, shortAgo } from '../lanes/DeliveryLanes'
export type { DeliveryLanesProps } from '../lanes/DeliveryLanes'
export { LANE_STAGES, STAGE_LABEL, WAITING_LABEL, stageLabel } from '../lanes/model'
export type { DeliveryLane, DeliveryLanesData, LaneStage, LaneStageKey, LaneSource, LaneWord } from '../lanes/model'
/** @deprecated Import from @bifrost/ui/city/lanesSample. Kept until the Console's tests move there; it puts the invented
 * lanes into every bundle that draws lanes (written-in facts scan 2026-12-02, item 36). */
export { SAMPLE_LANES, SAMPLE_LANES_DATA } from '../lanes/sample'

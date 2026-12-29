import { RECORDED_BRIEFS } from '../recorded-briefs'
import { Station, type Screen } from '../station'
import lab from './lab.gen.json'
import type { LabSample, Sample } from './sample'
import { LAB_PART } from './lab-stages'
import { whySteps } from './parts'
import { makeSpec, type StageId } from './spec'
import recording from './state.gen.json'
import { fromState, type Lab, type Recording } from './state'

/**
 * The Model migration station on the lab's recorded run, for the site. Nothing here calls a model, runs a command or
 * writes a file. The stages are in ./spec.tsx, which the buyer's own page shares, and the lab's words for them in ./lab-stages.tsx.
 */
export * from './spec'
export { whySteps }

/** The spec as the site plays it: the shared stages, with the lab's part. */
export const SPEC = makeSpec(LAB_PART)

export const RECORDING = recording as unknown as Recording
export const LAB = lab as Lab
/** The lab's run as the stages draw it: the Stack's own state documents, with the lab's dates and names. */
export const SAMPLE: LabSample = fromState(RECORDING, LAB)

export function ModelMigrationStation({ sample = SAMPLE, start = 'setup', asking }: { sample?: Sample; start?: Screen<StageId>; asking?: boolean }) {
  return <Station spec={SPEC} state={sample} start={start} asking={asking} briefs={RECORDED_BRIEFS} />
}

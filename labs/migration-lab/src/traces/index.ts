import recording from './recording.json'
import port from './prompt-port.json'
import arm from './stack-arm.json'
import plan from './run-plan.json'
import sw from './switch.json'
import type { PromptPort, Recording, RunPlan, StackArm, Switch } from './types'

/** Six retiring models and their named successors on the same 100 calls, four trials a side (2026-11-29). */
export const RECORDING = recording as Recording

/** The Stack's grading against the lab's own grader on the same stored answers (Experiment 6). */
export const STACK_ARM = arm as StackArm

/** The no-go successors replayed on a system prompt rewritten for them, two ways (Experiment 4). */
export const PROMPT_PORT = port as PromptPort

/** Request features across all eleven models, and every switch between them, from stored answers (Experiments 7 and 8). */
export const SWITCH = sw as Switch

/** Plans that make fewer calls, replayed on the stored answers of all eleven models (Experiment 9). */
export const RUN_PLAN = plan as RunPlan

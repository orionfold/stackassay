/**
 * Browser-safe entry: types, engine and this repo's scan. The Node scanner is at '@stackassay/inform/scan'. Stack Assay's
 * own business profile and TO-BE stack are founder-only, in the business OS repo (ADR 0024).
 */
export * from './types'
export * from './engine'
export { SIGNATURES } from './signatures'
export * from './customer'
export * from './progress'
export { classify, TEXT_FILE, type ScanFile } from './classify'
import scan from './profiles/stackassay.json'
import type { RepoScan } from './types'

/** This repository, as the scanner read it (regenerate: pnpm --filter @stackassay/inform scan). */
export const STACKASSAY_SCAN = scan as RepoScan

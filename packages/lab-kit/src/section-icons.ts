import {
  BadgeCheck, BookOpen, CircleCheckBig, CircleMinus, Eye, UserRound, Briefcase, Building2, CircleCheck, CircleHelp, Columns2, FileText, FlaskConical, Footprints,
  Gauge, History, Info, LayoutGrid, Layers, Library, Lightbulb, ListChecks, Map, Microscope, Newspaper, Package,
  Puzzle, ScrollText, ShieldCheck, Users, Wallet, Workflow, type LucideIcon,
} from 'lucide-react'

/**
 * The icon beside each in-page menu item (the "On this page" bar; founder, 2026-11-23), by section id. Every Lucide,
 * like the action pills (DESIGN.md, Components). Ids not listed are a lab's experiments, which share the flask.
 * The contents sidebar on long pages stays text only.
 */
export const SECTION_ICONS: Record<string, LucideIcon> = {
  // Tracks and labs
  briefing: FileText,
  finding: Lightbulb,
  explainers: Footprints,
  found: Microscope,
  players: Users,
  stack: Layers,
  experiments: FlaskConical,
  sources: Library,
  'stack-arm': Package,
  // Findings
  briefings: Layers,
  capabilities: Puzzle,
  timeline: History,
  claims: ListChecks,
  // Stacks, Stack pages, Platform, pricing
  catalog: LayoutGrid,
  stacks: LayoutGrid,
  compare: Columns2,
  how: Workflow,
  why: Lightbulb,
  cases: Briefcase,
  evidence: Gauge,
  included: CircleCheck,
  what: CircleCheck,
  proof: BadgeCheck,
  releases: ScrollText,
  terms: ScrollText,
  independence: ShieldCheck,
  questions: CircleHelp,
  enterprise: Building2,
  pricing: Wallet,
  // About and the site's own sections
  about: Info,
  method: Microscope,
  reading: BookOpen,
  tracks: Map,
  stories: Newspaper,
  inform: Lightbulb,
  findings: Layers,
  // A Signal read: its four calls (CALL_ICONS), the posts, the businesses, your own read
  happened: History,
  posts: Library,
  ideas: Briefcase,
  next: UserRound,
}

/**
 * One icon per call on a Signal read (the founder, 2026-12-08), the same wherever the call is named: the On this page
 * bar, the read at a glance, the section headings, Your call, the index and the four calls.
 */
export const CALL_ICONS: Record<'decide' | 'test' | 'watch' | 'ignore', LucideIcon> = { decide: CircleCheckBig, test: FlaskConical, watch: Eye, ignore: CircleMinus }
Object.assign(SECTION_ICONS, CALL_ICONS)

export const sectionIcon = (id: string): LucideIcon => SECTION_ICONS[id] ?? FlaskConical

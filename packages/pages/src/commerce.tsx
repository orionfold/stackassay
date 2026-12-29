import type { Stack } from '@stackassay/tracks'
import { createContext, useContext, type ComponentType, type ReactNode } from 'react'

/**
 * The action slots on the Stacks pages (ADR 0039). Nothing is sold (2026-12-28: every Stack and Assay Platform are
 * free and open source), so the pages themselves say so and show the install line (GetIt.tsx). What is left here is
 * what an app adds of its own: Assay Platform fills `included` and `Owned` with what an instance has of a Stack and
 * what to do next. The price fields and the buy slots are kept so an app written against the earlier shape still
 * type-checks; the pages no longer read them.
 */
export interface StackBuyProps {
  stack: Stack
  /** Where on the page the action sits, for the funnel (`stack-page-<id>`). */
  from: string
  label: string
  variant?: 'primary' | 'secondary'
}

export interface StackCommerce {
  /** @deprecated Not read: nothing is priced. */
  usd?: (n: number) => string
  /** @deprecated Not read: nothing is priced. */
  stackUsd?: number
  /** @deprecated Not read: nothing is priced. */
  stackUsdMonthly?: number
  /** Assay Platform as the catalogue shows it. The two prices are not read. */
  platform: { name: string; usdPerYear?: number; usdPerMonth?: number; forWhom: string; status: string }
  /** The app's own action for one Stack where the reader already has it (`included`); the public site renders nothing. */
  Buy: ComponentType<StackBuyProps>
  /** @deprecated Not rendered. */
  BuyPlatform?: ComponentType<{ from: string; label: string; variant?: 'primary' | 'secondary' }>
  /** Assay Platform's picture beside its hero under a Stack's Other Stacks; absent where the app has none. */
  platformPicture?: ReactNode
  /** @deprecated Not rendered. */
  AlreadyBought?: ComponentType<{ className?: string }>
  /**
   * Set when the reader already has every Stack (an Assay Platform instance): the line shown where the install line
   * would be. The product page then drops the questions, the Platform card and the closing install block.
   */
  included?: string
  /**
   * With `included`: the whole box where the install line would be, drawn by the app that has the Stack (what it has
   * of the Stack and what to do next). Without it the box states `included`, the action and the release on file.
   */
  Owned?: ComponentType<{ stack: Stack }>
}

const Ctx = createContext<StackCommerce | null>(null)

export function CommerceProvider({ commerce, children }: { commerce: StackCommerce; children: ReactNode }) {
  return <Ctx.Provider value={commerce}>{children}</Ctx.Provider>
}

export function useCommerce(): StackCommerce {
  const c = useContext(Ctx)
  if (!c) throw new Error('A Stacks page needs its slots (pass `commerce`).')
  return c
}

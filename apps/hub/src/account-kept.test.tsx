import { emptyRead, setCall, toggleKept, readCounts } from '@stackassay/lab-kit'
import { callChanges, claimOf, KEEP_COPY, keptChanged, keptInfo, keptMarkdown, stoodToken } from '@stackassay/pages'
import { BRIDGE_ROWS, SIGNALS, STACKS, TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ACCOUNT_KEPT_COPY, CallsCardBody, CARD_ITEMS, KeptCardBody, yourCalls, yourKept } from './AccountKept'
import { accountView, readLabelAll, UNSAVED_COPY } from './AccountPage'
import { readExport } from './AccountIdeas'

const signal = SIGNALS[0]
const claim = signal.claims[0]
const ref = `claim:${signal.id}/${claim.id}`

describe('Your calls and Kept, on the account (ADR 0043)', () => {
  it('finds what every kind of reference points at, with an address on the site', () => {
    expect(keptInfo(ref)).toMatchObject({ kind: 'claim', words: claim.text, page: signal.title, path: `signal/${signal.id}/#claim-${claim.id}` })
    expect(keptInfo(`row:${BRIDGE_ROWS[0].id}`)?.path).toBe(`what-ai-can-do/#row-${BRIDGE_ROWS[0].id}`)
    expect(keptInfo(`track:${TRACKS[0].id}`)?.path).toBe(`tracks/${TRACKS[0].id}/`)
    expect(keptInfo(`stack:${STACKS[0].id}`)?.page).toBe(STACKS[0].name)
    expect(keptInfo('claim:no-such-read/no-claim')).toBeNull()
    expect(keptInfo('figure:model-migration-to-stack/figure-1')).toMatchObject({ where: 'Lab story', path: 'stories/model-migration-to-stack/#figure-1' })
    expect(keptInfo('finding:model-migration-to-stack/2')?.path).toBe('stories/model-migration-to-stack/#key-findings')
    expect(keptInfo('table:model-migration-to-stack/figure-1')).toBeNull()
    expect(keptInfo('figure:no-such-story/figure-1')).toBeNull()
    expect(claimOf('stack:model-migration')).toBeNull()
  })

  it('gives every claim of every read a reference the file accepts', () => {
    for (const s of SIGNALS) for (const c of s.claims) expect(setCall(emptyRead(), `claim:${s.id}/${c.id}`, 'test', 1, stoodToken(s, c)).calls, `${s.id}/${c.id}`).toBeDefined()
    for (const r of BRIDGE_ROWS) expect(toggleKept(emptyRead(), `row:${r.id}`).kept, r.id).toBeDefined()
    for (const s of STACKS) expect(toggleKept(emptyRead(), `stack:${s.id}`).kept, s.id).toBeDefined()
    for (const t of TRACKS) expect(toggleKept(emptyRead(), `track:${t.id}`).kept, t.id).toBeDefined()
  })

  it('lists a call beside ours, and marks it only when ours has moved since', () => {
    const same = setCall(emptyRead(), ref, 'watch', 5, stoodToken(signal, claim))
    expect(yourCalls(same)).toMatchObject([{ ref, call: 'watch', changes: [] }])
    const other = claim.route === 'ignore' ? 'decide' : 'ignore'
    const moved = setCall(emptyRead(), ref, 'watch', 5, `${other}/${claim.verdict}/thin`)
    const lines = yourCalls(moved)[0].changes
    expect(lines[0]).toMatch(/^Our call moved from /)
    expect(callChanges({ call: 'watch', at: 1 }, signal, claim)).toEqual([])
    expect(yourCalls(setCall(emptyRead(), 'claim:gone/gone', 'test', 1))).toEqual([])
  })

  it('shows a kept thing in the words it had, and says when the page has changed or dropped it', () => {
    const r = toggleKept(toggleKept(emptyRead(), ref, claim.text, 5), 'claim:gone/gone', 'Old words', 6)
    const [gone, kept] = yourKept(r)
    expect(gone.info).toBeNull()
    expect(keptChanged(kept, kept.info!)).toBe(false)
    expect(keptChanged({ at: 1, words: 'It said something else.' }, kept.info!)).toBe(true)
  })

  it('writes one Markdown file with every source, tagged as a copied link', () => {
    let r = setCall(emptyRead(), ref, 'test', Date.UTC(2026, 11, 7, 20), stoodToken(signal, claim))
    r = toggleKept(r, `stack:${STACKS[0].id}`, `${STACKS[0].name}. ${STACKS[0].summary}`, Date.UTC(2026, 11, 7, 20))
    const md = keptMarkdown({ kept: yourKept(r), calls: yourCalls(r), at: new Date(Date.UTC(2026, 11, 8, 20)), link: (path, content) => `https://stackassay.com/${path}?utm_content=${content}` })
    expect(md).toContain(`### ${claim.text}`)
    expect(md).toContain('- My call, December 7, 2026: **Test**')
    expect(md).toContain(`https://stackassay.com/signal/${signal.id}/#claim-${claim.id}?utm_content=claim-${signal.id}-${claim.id}`)
    expect(md).toContain(`> ${STACKS[0].name}. ${STACKS[0].summary}`)
    expect(md).toContain(`utm_content=stack-${STACKS[0].id}`)
  })

  it('puts kept things and calls in the download, and counts them for a file with nothing else', () => {
    const r = toggleKept(setCall(emptyRead(), ref, 'test', 5, 'decide/untested/for'), 'stack:model-migration', undefined, 6)
    const out = JSON.parse(readExport('r@acme.test', r, new Date(0))) as { kept: unknown[]; calls: unknown[] }
    expect(out.calls).toEqual([{ claim: ref, call: 'test', called: new Date(5).toISOString(), oursWas: 'decide/untested/for' }])
    expect(out.kept).toEqual([{ ref: 'stack:model-migration', kept: new Date(6).toISOString() }])
    expect(readLabelAll(readCounts(r))).toBe('1 call and 1 thing kept')
    expect(UNSAVED_COPY.line('1 call')).toContain('This browser holds 1 call,')
    expect(UNSAVED_COPY.line('1 call')).toContain('The link also saves it to your account')
  })

  it('lists the newest three on each overview card, with ours beside a call', () => {
    let r = emptyRead()
    signal.claims.slice(0, 4).forEach((c, i) => (r = setCall(r, `claim:${signal.id}/${c.id}`, 'watch', i + 1, stoodToken(signal, c))))
    STACKS.slice(0, 2).forEach((s, i) => (r = toggleKept(r, `stack:${s.id}`, s.name, i + 1)))
    const calls = renderToStaticMarkup(<CallsCardBody read={r} />)
    expect(calls.match(/<li/g)?.length).toBe(Math.min(CARD_ITEMS, signal.claims.slice(0, 4).length))
    expect(calls).toContain('Yours: Watch. Ours: ')
    const kept = renderToStaticMarkup(<KeptCardBody read={r} />)
    expect(kept.match(/<li/g)?.length).toBe(2)
    expect(kept).toContain(STACKS[1].name)
  })

  it('has a view each, and words that name no count of other readers', () => {
    expect(accountView('#calls')).toBe('calls')
    expect(accountView('#kept')).toBe('kept')
    expect(ACCOUNT_KEPT_COPY.callsCard(2, 1)).toBe('You have made 2 calls on Signal claims. Ours has moved on 1 of them since.')
    expect(KEEP_COPY.differs('Decide', 'Test')).toBe('Ours is Decide. Yours is Test.')
  })
})

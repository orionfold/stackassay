// @vitest-environment happy-dom
/**
 * Validates the scripted arena samples with each library's own parser/validator,
 * including partial (mid-stream) inputs, so the demo never shows a broken trace.
 */
import { compileSpecStream, createSpecStreamCompiler, validateSpec, type Spec } from '@json-render/core'
import { createParser, createStreamingParser } from '@openuidev/react-lang'
import { openuiLibrary } from '@openuidev/react-ui/genui-lib'
import { MessageProcessor, type A2uiMessage } from '@a2ui/web_core/v0_9'
import { basicCatalog } from '@a2ui/web_core/v0_9/basic_catalog'
import { describe, expect, it } from 'vitest'
import { OPENUI_SAMPLE } from './openui'
import { DECLARATIVE_OPENUI } from './spectrum-samples'
import { JSONRENDER_SAMPLE } from './jsonrender'
import { A2UI_SAMPLE } from './a2ui'
import { chunkTokens } from '@stackassay/lab-kit'

describe('OpenUI Lang sample', () => {
  const parser = createParser(openuiLibrary.toJSONSchema(), openuiLibrary.root)

  it('parses completely with no errors, unresolved refs or orphans', () => {
    const r = parser.parse(OPENUI_SAMPLE)
    expect(r.meta.errors).toEqual([])
    expect(r.meta.unresolved).toEqual([])
    expect(r.meta.orphaned).toEqual([])
    expect(r.meta.incomplete).toBe(false)
  })

  it('spectrum declarative sample parses cleanly', () => {
    const r = parser.parse(DECLARATIVE_OPENUI)
    expect(r.meta.errors).toEqual([])
    expect(r.meta.unresolved).toEqual([])
    expect(r.meta.orphaned).toEqual([])
  })

  it('tolerates every token-sized prefix (streaming)', () => {
    const sp = createStreamingParser(openuiLibrary.toJSONSchema(), openuiLibrary.root)
    let last
    for (const c of chunkTokens(OPENUI_SAMPLE)) last = sp.push(c)
    expect(last!.meta.errors).toEqual([])
    expect(last!.meta.unresolved).toEqual([])
  })
})

describe('json-render sample', () => {
  it('compiles to a valid spec', () => {
    const spec = compileSpecStream(JSONRENDER_SAMPLE) as unknown as Spec
    expect(validateSpec(spec)).toEqual({ valid: true, issues: [] })
    expect(Object.keys(spec.elements)).toHaveLength(10)
  })

  it('applies incrementally from token-sized chunks', () => {
    const c = createSpecStreamCompiler<Spec>()
    for (const chunk of chunkTokens(JSONRENDER_SAMPLE)) c.push(chunk)
    expect(validateSpec(c.getResult()).valid).toBe(true)
  })
})

describe('A2UI sample', () => {
  it('every line is a v0.9 message the processor accepts', () => {
    const p = new MessageProcessor([basicCatalog])
    const lines = A2UI_SAMPLE.trim().split('\n')
    for (const l of lines) p.processMessages([JSON.parse(l) as A2uiMessage])
    const surface = p.model.surfacesMap.get('dash')
    expect(surface).toBeDefined()
  })
})

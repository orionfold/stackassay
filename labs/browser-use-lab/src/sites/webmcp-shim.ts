/**
 * A faithful-enough polyfill of `document.modelContext` from the WebMCP draft
 * (W3C WebML Community Group, 13 Nov 2026): registerTool / getTools / executeTool, AbortSignal
 * unregistration, name and description validation, schema-stored-as-string with deep copies,
 * and DOMException names (InvalidStateError, NotFoundError, DataError, OperationError).
 * Chrome 149's origin trial provides the native object; this shim only installs when it is absent.
 *
 * RULE: self-contained (serialized with toString); see agent.ts.
 */
export function webmcpShim(win: Window) {
  const doc = win.document as Document & { modelContext?: unknown }
  if (doc.modelContext) return
  type Tool = {
    name: string
    title?: string
    description: string
    inputSchema?: object
    outputSchema?: object
    execute: (input: object, opts: { signal: AbortSignal }) => Promise<unknown>
    annotations?: Record<string, boolean>
  }
  type Stored = Omit<Tool, 'inputSchema' | 'outputSchema'> & { inputSchema?: string; outputSchema?: string }
  const registry = new Map<string, Stored>()
  const origin = 'https://shop.example'
  const fail = (name: string, msg: string) => new DOMException(msg, name)
  const target = new EventTarget()

  const modelContext = {
    async registerTool(tool: Tool, options: { signal?: AbortSignal } = {}) {
      if (!tool || typeof tool.name !== 'string' || !/^[A-Za-z0-9_.-]{1,128}$/.test(tool.name)) throw fail('InvalidStateError', 'Invalid tool name')
      if (!tool.description) throw fail('InvalidStateError', 'Tool description must not be empty')
      if (typeof tool.execute !== 'function') throw new TypeError('execute is required')
      if (registry.has(tool.name)) throw fail('InvalidStateError', `A tool named ${tool.name} is already registered`)
      if (options.signal?.aborted) return
      registry.set(tool.name, {
        ...tool,
        inputSchema: tool.inputSchema ? JSON.stringify(tool.inputSchema) : undefined,
        outputSchema: tool.outputSchema ? JSON.stringify(tool.outputSchema) : undefined,
        annotations: { readOnlyHint: false, untrustedContentHint: false, consequentialHint: false, debugging: false, ...tool.annotations },
      })
      options.signal?.addEventListener('abort', () => {
        registry.delete(tool.name)
        target.dispatchEvent(new Event('toolchange'))
      })
      target.dispatchEvent(new Event('toolchange'))
    },
    async getTools() {
      return [...registry.values()]
        .sort((a, b) => (a.name < b.name ? -1 : 1))
        .map((t) => ({
          name: t.name,
          title: t.title,
          description: t.description,
          inputSchema: t.inputSchema ? JSON.parse(t.inputSchema) : undefined,
          outputSchema: t.outputSchema ? JSON.parse(t.outputSchema) : undefined,
          annotations: { ...t.annotations },
          window: win,
          origin,
        }))
    },
    async executeTool(tool: { name: string }, input: object = {}, options: { signal?: AbortSignal } = {}) {
      const t = registry.get(tool?.name)
      if (!t) throw fail('NotFoundError', `No tool named ${tool?.name}`)
      const schema = t.inputSchema ? (JSON.parse(t.inputSchema) as { required?: string[]; properties?: Record<string, { type?: string; enum?: unknown[] }> }) : null
      if (schema) {
        for (const k of schema.required ?? []) if (!(k in input)) throw fail('DataError', `Missing required property ${k}`)
        for (const [k, v] of Object.entries(input)) {
          const p = schema.properties?.[k]
          if (!p) continue
          if (p.type && p.type !== (Array.isArray(v) ? 'array' : typeof v)) throw fail('DataError', `${k} must be ${p.type}`)
          if (p.enum && !p.enum.includes(v)) throw fail('DataError', `${k} must be one of ${p.enum.join(', ')}`)
        }
      }
      const ctrl = new AbortController()
      options.signal?.addEventListener('abort', () => ctrl.abort())
      let out: unknown
      try {
        out = await t.execute(JSON.parse(JSON.stringify(input)), { signal: ctrl.signal })
      } catch (e) {
        throw fail('OperationError', (e as Error).message)
      }
      try {
        return JSON.stringify(out ?? null)
      } catch {
        throw fail('OperationError', 'Tool result is not serializable')
      }
    },
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
  }
  Object.defineProperty(doc, 'modelContext', { value: modelContext, configurable: false })
}

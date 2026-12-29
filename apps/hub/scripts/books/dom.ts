/**
 * A small DOM toolkit over parse5 for the book builder: parse the compiled story HTML, find and drop nodes, rewrite
 * attributes, and serialise to XHTML (EPUB content documents are XML: void elements closed, every attribute quoted,
 * no named entities beyond the XML five).
 */
import { parseFragment } from 'parse5'
import type { DefaultTreeAdapterMap } from 'parse5'

export type Node = DefaultTreeAdapterMap['childNode'] | DefaultTreeAdapterMap['documentFragment']
export type El = DefaultTreeAdapterMap['element']
export type Parent = DefaultTreeAdapterMap['parentNode']

export const fragment = (html: string) => parseFragment(html)

export const isEl = (n: { nodeName: string }): n is El => 'tagName' in n

export const attr = (el: El, name: string) => el.attrs.find((a) => a.name === name)?.value

export function setAttr(el: El, name: string, value: string | null): void {
  const i = el.attrs.findIndex((a) => a.name === name)
  if (value === null) {
    if (i >= 0) el.attrs.splice(i, 1)
  } else if (i >= 0) el.attrs[i].value = value
  else el.attrs.push({ name, value })
}

export const hasClass = (el: El, c: string) => (attr(el, 'class') ?? '').split(/\s+/).includes(c)

/** Every element under `root`, depth first, in document order. */
export function* walk(root: Parent): Generator<El> {
  for (const c of root.childNodes) {
    if (isEl(c)) {
      yield c
      yield* walk(c)
    }
    // <template> content is not used in story HTML
  }
}

export const find = (root: Parent, test: (el: El) => boolean) => [...walk(root)].filter(test)
export const first = (root: Parent, test: (el: El) => boolean) => find(root, test)[0]

export function remove(el: El): void {
  const p = el.parentNode
  if (!p) return
  p.childNodes.splice(p.childNodes.indexOf(el), 1)
}

export function textOf(n: Parent | DefaultTreeAdapterMap['childNode']): string {
  if (n.nodeName === '#text') return (n as DefaultTreeAdapterMap['textNode']).value
  if ('childNodes' in n) return n.childNodes.map((c) => textOf(c)).join('')
  return ''
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escAttr = (s: string) => escText(s).replace(/"/g, '&quot;')
/** Control characters other than tab, newline and return are not allowed in XML. */
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')

const SVG_CASE: Record<string, string> = { viewbox: 'viewBox', preserveaspectratio: 'preserveAspectRatio', 'stroke-linecap': 'stroke-linecap' }

/** Serialise children of `n` as XHTML. */
export function xhtml(n: Parent | DefaultTreeAdapterMap['childNode']): string {
  if (n.nodeName === '#text') return escText(clean((n as DefaultTreeAdapterMap['textNode']).value))
  if (n.nodeName === '#comment') return ''
  if (!('childNodes' in n)) return ''
  const inner = n.childNodes.map((c) => xhtml(c)).join('')
  if (!isEl(n as { nodeName: string })) return inner
  const el = n as El
  const tag = el.tagName
  const attrs = el.attrs.map((a) => ` ${tag === 'svg' || el.namespaceURI === 'http://www.w3.org/2000/svg' ? (SVG_CASE[a.name] ?? a.name) : a.name}="${escAttr(clean(a.value))}"`).join('')
  const ns = tag === 'svg' ? ' xmlns="http://www.w3.org/2000/svg"' : ''
  if (VOID.has(tag)) return `<${tag}${attrs}/>`
  return `<${tag}${ns}${attrs}>${inner}</${tag}>`
}

export const serialize = (root: Parent) => root.childNodes.map((c) => xhtml(c)).join('')

/**
 * Snapshot a rendered page for the tell rules (rules.mjs). Self-contained, so Playwright can pass it to
 * page.evaluate(collectSnapshot). Reads computed styles only; changes nothing on the page.
 */
export function collectSnapshot(max = 8000) {
  const GENERIC = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace']
  const all = Array.from(document.body.querySelectorAll('*'))
  const index = new Map()
  const elements = []
  const pathOf = (el) => {
    const parts = []
    let n = el
    for (let d = 0; n && n !== document.body && d < 4; d++, n = n.parentElement) {
      let p = n.tagName.toLowerCase()
      if (n.id) { parts.unshift(`${p}#${n.id}`); break }
      const cls = typeof n.className === 'string' ? n.className.trim().split(/\s+/).filter((c) => !c.includes(':')).slice(0, 2).join('.') : ''
      if (cls) p += `.${cls}`
      parts.unshift(p)
    }
    return parts.join(' > ').slice(0, 140)
  }
  for (const el of all) {
    if (elements.length >= max) break
    const tag = el.tagName.toLowerCase()
    if (['script', 'style', 'noscript', 'template', 'svg', 'path', 'br'].includes(tag) || el.closest('svg')) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || s.display === 'none' || parseFloat(s.opacity) === 0) continue
    const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim()
    const fam = s.fontFamily.split(',').map((f) => f.trim().replace(/^['"]|['"]$/g, '').toLowerCase())
    const i = elements.length
    index.set(el, i)
    let parent = -1
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (index.has(p)) { parent = index.get(p); break }
    let headingAncestor = -1
    const h = el.closest('h1, h2, h3')
    if (h && index.has(h)) headingAncestor = index.get(h)
    elements.push({
      i,
      tag,
      path: pathOf(el),
      role: el.getAttribute('role'),
      selected: el.getAttribute('aria-selected') === 'true',
      ok: el.closest('[data-tell-ok]')?.getAttribute('data-tell-ok') ?? '',
      text: own.slice(0, 120),
      w: Math.round(r.width),
      h: Math.round(r.height),
      parent,
      headingAncestor,
      inNav: !!el.closest('nav'),
      font: s.fontFamily,
      generic: [...fam].reverse().find((f) => GENERIC.includes(f)) ?? null,
      fontSize: parseFloat(s.fontSize),
      fontStyle: s.fontStyle,
      color: s.color,
      upper: s.textTransform === 'uppercase',
      tracking: s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing) / parseFloat(s.fontSize),
      bg: s.backgroundColor,
      bgImage: s.backgroundImage === 'none' ? '' : s.backgroundImage.slice(0, 400),
      bgClip: s.webkitBackgroundClip || s.backgroundClip,
      borders: ['Top', 'Right', 'Bottom', 'Left'].map((e) => ({ w: s[`border${e}Style`] === 'none' ? 0 : parseFloat(s[`border${e}Width`]), c: s[`border${e}Color`] })),
      radius: parseFloat(s.borderTopLeftRadius) || 0,
      shadow: s.boxShadow,
      backdrop: s.backdropFilter || s.webkitBackdropFilter || 'none',
      before: null,
    })
  }
  // "before": a short element whose next element sibling is a heading, or wraps a group that starts with one.
  for (const [el, i] of index) {
    let next = el.nextElementSibling
    if (!next) continue
    const target = /^H[1-3]$/.test(next.tagName) ? next : next.querySelector(':scope > h1, :scope > h2, :scope > h3')
    if (target && index.has(target) && (target === next || next.firstElementChild === target)) elements[i].before = index.get(target)
  }
  const bs = getComputedStyle(document.body)
  return {
    url: location.href,
    title: document.title,
    body: { bg: bs.backgroundColor, font: bs.fontFamily, fontSize: parseFloat(bs.fontSize) },
    html: { bg: getComputedStyle(document.documentElement).backgroundColor },
    elements,
  }
}

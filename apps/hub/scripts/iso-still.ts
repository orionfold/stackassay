/**
 * The site's iso stills (story figures, the home tracks' pictures, share-card art): the explainer's iso view at 16:10,
 * 1200 x 750 CSS px, its view box fitted to what is drawn (not the blueprint) with a little air and widened or
 * heightened to 16:10, the blueprint to every edge (DESIGN.md, Isometric pictures). Run in the page with
 * `page.evaluate(fitIsoStill)`, then screenshot `.canvas`.
 */
export function fitIsoStill(): void {
  const svg = document.querySelector<SVGSVGElement>('.views>.v.on svg')
  if (!svg) return
  const boxes = ['.links', '.flows', '.ents', '.labels', '.marks']
    .map((k) => svg.querySelector<SVGGElement>(k)?.getBBox())
    .filter((b): b is DOMRect => !!b && b.width > 0)
  if (boxes.length) {
    let x0 = Math.min(...boxes.map((b) => b.x))
    let y0 = Math.min(...boxes.map((b) => b.y))
    const x1 = Math.max(...boxes.map((b) => b.x + b.width))
    const y1 = Math.max(...boxes.map((b) => b.y + b.height))
    const pad = Math.max(x1 - x0, y1 - y0) * 0.05
    x0 -= pad
    y0 -= pad
    // A little more air at the bottom, where the legend floats.
    let w = x1 + pad - x0
    let h = y1 + pad * 2.2 - y0
    if (w / h > 1.6) {
      y0 -= (w / 1.6 - h) / 2
      h = w / 1.6
    } else {
      x0 -= (h * 1.6 - w) / 2
      w = h * 1.6
    }
    svg.setAttribute('viewBox', `${x0} ${y0} ${w} ${h}`)
  }
  Object.assign(svg.style, { width: '1200px', height: '750px', maxHeight: 'none' })
}

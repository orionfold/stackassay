/** One intent — "help me pick a coffee subscription" — at three points on the generation spectrum. */

export const SPECTRUM_INTENT = 'I drink about 4 coffees a week, sometimes more. Which Northwind subscription should I get?'

export const PLANS = [
  { id: 'weekender', name: 'Weekender', price: 18, cups: 20, perks: ['Any size', 'Weekends + Fridays'] },
  { id: 'daily', name: 'Daily', price: 39, cups: 30, perks: ['One drink a day', 'Free oat milk'] },
  { id: 'unlimited', name: 'Unlimited', price: 59, cups: 60, perks: ['Fair use 60/mo', 'Skip the line'] },
]

/** Static: the model only fills a typed tool call; the component is hand-built. */
export const STATIC_TOOL_CALL = {
  type: 'tool-show_plan_comparison',
  state: 'input-available',
  input: { plans: ['weekender', 'daily', 'unlimited'], recommended: 'weekender', reason: '≈17 cups/month fits Weekender with room to spare' },
}

/** Declarative: the model arranges catalog components (OpenUI Lang, stock library). */
export const DECLARATIVE_OPENUI = `root = Stack([head, chart, table, cta])
head = CardHeader("Weekender fits you best", "~17 cups a month at your pace")
chart = BarChart(["Weekender", "Daily", "Unlimited"], [cost], "grouped", "Plan", "$ per cup at 17 cups", 180)
cost = Series("$ per cup", [1.06, 2.29, 3.47])
table = Table([Col("Plan", ["Weekender", "Daily", "Unlimited"]), Col("Monthly", ["$18", "$39", "$59"]), Col("Cups included", ["20", "30", "60"])])
cta = Buttons([Button("Start Weekender", @ToAssistant("Start the Weekender plan"), "primary"), Button("What if I drink more?", @ToAssistant("Show me plans if I drink 2 coffees a day"), "secondary")])
`

/**
 * Open-ended: the model writes the whole widget. Rendered in a sandboxed iframe with a
 * postMessage bridge — the MCP Apps pattern (host-enforced isolation, message-only I/O).
 */
export const OPEN_ENDED_HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<style>
  :root{--ink:#1d1c1a;--muted:#77736b;--line:#e3e0d9;--bg:#fff;--accent:#c2410c}
  body{margin:0;font:14px/1.45 ui-sans-serif,system-ui;color:var(--ink);background:var(--bg);padding:14px}
  h3{margin:0 0 2px;font-size:16px} .muted{color:var(--muted);font-size:12px}
  input[type=range]{width:100%;accent-color:var(--accent);margin:14px 0 4px}
  .cups{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums}
  .row{display:flex;gap:8px;margin-top:12px}
  .plan{flex:1;border:1px solid var(--line);border-radius:12px;padding:10px;transition:.2s}
  .plan.best{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 25%,transparent)}
  .plan b{display:block} .price{font-variant-numeric:tabular-nums;font-size:18px;font-weight:600}
  .cup{display:inline-block;width:9px;height:12px;border-radius:0 0 4px 4px;background:var(--accent);margin:1px;opacity:.85}
  button{margin-top:12px;width:100%;padding:9px;border:0;border-radius:10px;background:var(--accent);color:#fff;font-weight:600;cursor:pointer}
</style></head><body>
<h3>How much coffee, really?</h3>
<div class="muted">Drag to your weekly habit — the cheapest plan lights up.</div>
<input id="r" type="range" min="1" max="21" value="4">
<div><span class="cups" id="n">4</span> <span class="muted">cups / week</span></div>
<div id="viz"></div>
<div class="row" id="plans"></div>
<button id="go">Choose this plan</button>
<script>
const plans=[{n:"Weekender",p:18,c:20,over:2.5},{n:"Daily",p:39,c:30,over:2},{n:"Unlimited",p:59,c:60,over:0}];
const r=document.getElementById('r'),n=document.getElementById('n'),viz=document.getElementById('viz'),el=document.getElementById('plans');
let best;
function cost(pl,m){return pl.p+Math.max(0,m-pl.c)*pl.over}
function draw(){const w=+r.value,m=Math.round(w*4.33);n.textContent=w;
  viz.innerHTML='<span class="cup"></span>'.repeat(Math.min(m,60))+'<div class="muted">'+m+' cups / month</div>';
  const costs=plans.map(pl=>cost(pl,m));const min=Math.min(...costs);best=plans[costs.indexOf(min)];
  el.innerHTML=plans.map((pl,i)=>'<div class="plan'+(pl===best?' best':'')+'"><b>'+pl.n+'</b><div class="price">$'+costs[i].toFixed(0)+'</div><div class="muted">$'+(costs[i]/m).toFixed(2)+'/cup</div></div>').join('');}
r.oninput=draw;draw();
document.getElementById('go').onclick=()=>parent.postMessage({type:'ui/message',text:'Start the '+best.n+' plan ('+r.value+' cups/week)'},'*');
</script></body></html>`

export const OPEN_ENDED_SYSTEM_PROMPT = `You write a single self-contained interactive HTML widget that answers the user's request.
Output ONLY the HTML document — no prose, no code fences. Inline all CSS and JS; no external resources (they are blocked).
Light theme only (white background). Keep it under ~120 lines.
To send a message back to the chat, call: parent.postMessage({type:'ui/message', text:'...'}, '*').`

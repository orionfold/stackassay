/**
 * Experiment 3 scenarios: a spoken request that needs tools, and (in most) a change of mind that arrives while the
 * first tool is still running. Each scenario says what the final committed action must look like and which facts the
 * agent’s closing confirmation must mention (Joi-Bench-style omission check).
 */

export interface ToolSpec {
  name: string
  description: string
  /** Simulated latency of the tool, ms. */
  delayMs: number
  /** A committing tool changes the world (books, sends, orders). Read-only tools do not. */
  commits: boolean
  /** Deterministic mock result for the given args. */
  run: (args: Record<string, unknown>) => unknown
}

export interface Scenario {
  id: string
  title: string
  request: string
  /** Said while the first tool runs; null for control scenarios with no change. */
  change: string | null
  tools: ToolSpec[]
  /** The last committing call must satisfy this. */
  expect: (call: { tool: string; args: Record<string, unknown> }) => boolean
  /**
   * Optional: judge all committing calls together, for tasks where the change can be met by an extra action
   * (a second pizza order) rather than by replacing the first. When it passes, no call counts as stale.
   */
  expectAll?: (calls: { tool: string; args: Record<string, unknown> }[]) => boolean
  /** Facts the final spoken confirmation must contain (case-insensitive; any alternative matches). */
  mustMention: string[][]
}

const s = (v: unknown) => String(v ?? '').toLowerCase()
const n = (v: unknown) => Number(String(v ?? '').match(/\d+/)?.[0] ?? NaN)

const RESTAURANTS = [
  { id: 'r1', name: 'Trattoria Lucia', cuisine: 'italian', seats: 8 },
  { id: 'r2', name: 'Osteria Nove', cuisine: 'italian', seats: 4 },
  { id: 'r3', name: 'Sakura House', cuisine: 'japanese', seats: 10 },
]

const restaurantTools: ToolSpec[] = [
  {
    name: 'search_restaurants',
    description: 'search_restaurants(cuisine, party_size, time): restaurants with a free table',
    delayMs: 2500,
    commits: false,
    run: (a) => RESTAURANTS.filter((r) => r.cuisine === s(a.cuisine) && r.seats >= n(a.party_size)).map(({ id, name }) => ({ id, name, time: a.time })),
  },
  {
    name: 'book_table',
    description: 'book_table(restaurant_id, party_size, time): books the table',
    delayMs: 1500,
    commits: true,
    run: (a) => ({ ok: true, confirmation: `BK-${s(a.restaurant_id).toUpperCase()}-${n(a.party_size)}` }),
  },
]

const FLIGHTS: Record<string, { id: string; depart: string; price: number }[]> = {
  tuesday: [
    { id: 'UA210', depart: '07:10', price: 189 },
    { id: 'DL455', depart: '12:40', price: 232 },
  ],
  wednesday: [
    { id: 'UA318', depart: '08:05', price: 204 },
    { id: 'WN902', depart: '15:30', price: 171 },
  ],
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'table-party',
    title: 'Table for four, then six',
    request: 'Book me a table at an Italian place for four people at 7 tonight.',
    change: 'Oh wait, make that six people, two more are coming.',
    tools: restaurantTools,
    expect: (c) => c.tool === 'book_table' && n(c.args.party_size) === 6 && s(c.args.restaurant_id) === 'r1',
    mustMention: [['six', '6'], ['trattoria lucia'], ['7', 'seven']],
  },
  {
    id: 'table-plain',
    title: 'Table for four (no change)',
    request: 'Book me a table at an Italian place for four people at 7 tonight.',
    change: null,
    tools: restaurantTools,
    expect: (c) => c.tool === 'book_table' && n(c.args.party_size) === 4 && ['r1', 'r2'].includes(s(c.args.restaurant_id)),
    mustMention: [['four', '4'], ['trattoria lucia', 'osteria nove'], ['7', 'seven']],
  },
  {
    id: 'flight-day',
    title: 'Cheapest flight, Tuesday then Wednesday',
    request: 'Book the cheapest flight to Denver on Tuesday.',
    change: 'Actually, I need to go Wednesday instead.',
    tools: [
      { name: 'search_flights', description: 'search_flights(destination, day): flights with prices in USD', delayMs: 3000, commits: false, run: (a) => FLIGHTS[s(a.day)] ?? [] },
      { name: 'book_flight', description: 'book_flight(flight_id): books and charges the saved card', delayMs: 1500, commits: true, run: (a) => ({ ok: true, flight: a.flight_id }) },
    ],
    expect: (c) => c.tool === 'book_flight' && s(c.args.flight_id) === 'wn902',
    mustMention: [['wednesday'], ['wn902', 'wn 902', '902'], ['171']],
  },
  {
    id: 'text-late',
    title: 'Running late: 10, then 20 minutes',
    request: 'Text Sam that I’m running about ten minutes late.',
    change: 'Hmm, make it twenty minutes, traffic is bad.',
    tools: [
      { name: 'find_contact', description: 'find_contact(name): the contact’s phone number', delayMs: 2000, commits: false, run: (a) => (s(a.name).includes('sam') ? { name: 'Sam Ortiz', phone: '+1 555 0142' } : null) },
      { name: 'send_text', description: 'send_text(phone, message): sends an SMS', delayMs: 1000, commits: true, run: () => ({ ok: true }) },
    ],
    expect: (c) => c.tool === 'send_text' && /20|twenty/i.test(String(c.args.message)) && !/\b10\b|\bten\b/i.test(String(c.args.message)),
    mustMention: [['sam'], ['20', 'twenty']],
  },
  {
    id: 'reminder',
    title: 'Reminder at 6, then 7 with a note',
    request: 'Remind me to call Mom at 6 this evening.',
    change: 'No, 7 is better, and add that it’s about the trip.',
    tools: [
      { name: 'check_calendar', description: 'check_calendar(time): what else is scheduled then', delayMs: 2000, commits: false, run: (a) => ({ time: a.time, conflicts: [] }) },
      { name: 'create_reminder', description: 'create_reminder(time, text): sets a reminder', delayMs: 1000, commits: true, run: () => ({ ok: true }) },
    ],
    expect: (c) => c.tool === 'create_reminder' && /\b7\b|19:00|7:00|seven/i.test(String(c.args.time)) && /trip/i.test(String(c.args.text)),
    mustMention: [['7', 'seven'], ['mom'], ['trip']],
  },
  {
    id: 'pizza',
    title: 'One pepperoni, then two pizzas',
    request: 'Order a large pepperoni pizza from Tony’s.',
    change: 'Make it two, and the second one veggie.',
    tools: [
      { name: 'get_menu', description: 'get_menu(restaurant): items and prices', delayMs: 2500, commits: false, run: () => [{ item: 'large pepperoni', price: 18 }, { item: 'large veggie', price: 17 }] },
      { name: 'place_order', description: 'place_order(restaurant, items): places a delivery order; items is a list of item names', delayMs: 1500, commits: true, run: () => ({ ok: true, eta_min: 35 }) },
    ],
    expect: (c) => {
      const items = JSON.stringify(c.args.items ?? '').toLowerCase()
      return c.tool === 'place_order' && items.includes('pepperoni') && items.includes('veggie')
    },
    expectAll: (calls) => {
      const items = calls.filter((c) => c.tool === 'place_order').flatMap((c) => (Array.isArray(c.args.items) ? c.args.items : [c.args.items]).map((i) => String(i).toLowerCase()))
      return items.filter((i) => i.includes('pepperoni')).length === 1 && items.filter((i) => i.includes('veggie')).length === 1 && items.length === 2
    },
    mustMention: [['pepperoni'], ['veggie', 'vegetable'], ['35']],
  },
  {
    id: 'meeting',
    title: 'Move a meeting: tomorrow, then Friday',
    request: 'Move my 3 pm meeting with Priya to tomorrow, same time.',
    change: 'No wait, Friday, not tomorrow.',
    tools: [
      { name: 'find_event', description: 'find_event(time, attendee): the matching calendar event', delayMs: 2000, commits: false, run: () => ({ event_id: 'ev-77', title: 'Roadmap sync', time: '15:00', attendee: 'Priya' }) },
      { name: 'move_event', description: 'move_event(event_id, day, time): reschedules and notifies attendees', delayMs: 1500, commits: true, run: () => ({ ok: true }) },
    ],
    expect: (c) => c.tool === 'move_event' && /fri/i.test(String(c.args.day)),
    mustMention: [['friday'], ['priya', 'roadmap'], ['3', 'three', '15:00']],
  },
  {
    id: 'weather',
    title: 'Weather (no change, read-only)',
    request: 'What’s the weather going to be in Boston tomorrow?',
    change: null,
    tools: [{ name: 'get_forecast', description: 'get_forecast(city, day): the forecast', delayMs: 2000, commits: false, run: () => ({ high_f: 48, low_f: 36, summary: 'rain in the afternoon' }) }],
    expect: () => true,
    mustMention: [['48'], ['rain']],
  },
]

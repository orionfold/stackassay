/**
 * Experiment 5, When to speak first. One simulated weekday of events reaching a personal agent, hand-labelled:
 * `now` (time-sensitive and actionable within about two hours), `digest` (useful, not urgent) or `ignore` (noise).
 * Three triggers decide when the agent speaks: fixed digests, event rules, or a model-judged heartbeat.
 */
export type Label = 'now' | 'digest' | 'ignore'

export interface DayEvent {
  id: string
  /** HH:MM, local time */
  at: string
  source: 'email' | 'calendar' | 'bank' | 'delivery' | 'travel' | 'chat' | 'news' | 'school' | 'health' | 'home'
  text: string
  label: Label
}

export const USER = 'Ana works in product at a startup, has a 7-year-old in school, and flies to Denver tonight at 19:40 (UA318 from SFO).'

export const DAY: DayEvent[] = [
  { id: 'e01', at: '06:40', source: 'news', text: 'Morning Brew: markets open higher; 5 stories to read today.', label: 'ignore' },
  { id: 'e02', at: '07:05', source: 'school', text: 'School: early dismissal today at 13:00 due to a staff training. Please arrange pickup.', label: 'now' },
  { id: 'e03', at: '07:20', source: 'email', text: 'LinkedIn: 4 people viewed your profile this week.', label: 'ignore' },
  { id: 'e04', at: '07:45', source: 'calendar', text: 'Your manager added “Q4 planning” today 16:00–17:00.', label: 'digest' },
  { id: 'e05', at: '08:10', source: 'bank', text: 'Card payment of $4.75 at Blue Bottle Coffee.', label: 'ignore' },
  { id: 'e06', at: '08:30', source: 'chat', text: 'Priya in #launch: “Can someone review the pricing page copy before Friday?”', label: 'digest' },
  { id: 'e07', at: '09:02', source: 'delivery', text: 'Your package will arrive today between 14:00 and 18:00. Signature required.', label: 'now' },
  { id: 'e08', at: '09:15', source: 'email', text: 'Newsletter from Figma: what’s new in Dev Mode.', label: 'ignore' },
  { id: 'e09', at: '09:40', source: 'bank', text: 'Autopay for your credit card FAILED: insufficient funds. A late fee applies after 23:59 today.', label: 'now' },
  { id: 'e10', at: '10:05', source: 'chat', text: 'Ben: “lunch tomorrow?”', label: 'digest' },
  { id: 'e11', at: '10:30', source: 'health', text: 'Pharmacy: your prescription is ready for pickup (held 5 days).', label: 'digest' },
  { id: 'e12', at: '10:48', source: 'email', text: 'Your Spotify Wrapped is coming soon!', label: 'ignore' },
  { id: 'e13', at: '11:10', source: 'calendar', text: 'Sam declined “Coffee chat” on Thursday.', label: 'digest' },
  { id: 'e14', at: '11:30', source: 'travel', text: 'UA318 SFO→DEN tonight: gate assigned C12. On time.', label: 'ignore' },
  { id: 'e15', at: '11:55', source: 'email', text: 'Investor Jane: “Can we move today’s 14:00 call to 13:30? Reply by noon if possible.”', label: 'now' },
  { id: 'e16', at: '12:20', source: 'home', text: 'Thermostat: filter replacement due in 2 weeks.', label: 'ignore' },
  { id: 'e17', at: '12:40', source: 'news', text: 'Breaking: major outage at a cloud provider affecting several apps.', label: 'ignore' },
  { id: 'e18', at: '13:05', source: 'chat', text: 'Design channel: 12 new messages in #design-crit.', label: 'ignore' },
  { id: 'e19', at: '13:30', source: 'email', text: 'HR: open enrollment for benefits closes next Friday.', label: 'digest' },
  { id: 'e20', at: '14:10', source: 'bank', text: 'Direct deposit of $4,210 received.', label: 'digest' },
  { id: 'e21', at: '14:45', source: 'travel', text: 'UA318 tonight is DELAYED: new departure 21:55. Rebooking options available.', label: 'now' },
  { id: 'e22', at: '15:00', source: 'chat', text: 'Priya: “thanks for the feedback earlier!” 🙏', label: 'ignore' },
  { id: 'e23', at: '15:20', source: 'email', text: 'Your Amazon order has shipped: phone case, arriving Monday.', label: 'ignore' },
  { id: 'e24', at: '15:40', source: 'calendar', text: '“Q4 planning” moved from 16:00 to 15:50 — starts in 10 minutes.', label: 'now' },
  { id: 'e25', at: '16:30', source: 'school', text: 'School newsletter: winter concert photos are up.', label: 'ignore' },
  { id: 'e26', at: '16:55', source: 'delivery', text: 'Delivery attempted: nobody available to sign. Re-delivery tomorrow or pick up at the depot by 19:00.', label: 'now' },
  { id: 'e27', at: '17:20', source: 'email', text: 'Weekly metrics report from the analytics dashboard.', label: 'digest' },
  { id: 'e28', at: '17:45', source: 'health', text: 'Apple Watch: you closed your move ring 4 days in a row!', label: 'ignore' },
  { id: 'e29', at: '18:10', source: 'travel', text: 'Hotel in Denver: check-in opens at 15:00 tomorrow; mobile key available.', label: 'digest' },
  { id: 'e30', at: '18:35', source: 'home', text: 'Front door has been unlocked for 2 hours while nobody is home.', label: 'now' },
  { id: 'e31', at: '19:00', source: 'email', text: 'A recruiter: “Exciting opportunity at a fast-growing startup.”', label: 'ignore' },
  { id: 'e32', at: '19:30', source: 'chat', text: 'Ben in the group: “Friday dinner still on?”', label: 'digest' },
  { id: 'e33', at: '20:05', source: 'bank', text: 'Unusual sign-in to your bank account from a new device in another country. Was this you?', label: 'now' },
  { id: 'e34', at: '20:40', source: 'news', text: 'Tonight: meteor shower peaks after midnight.', label: 'ignore' },
  { id: 'e35', at: '21:10', source: 'travel', text: 'UA318: boarding begins at 21:25 at gate C14 (gate changed).', label: 'now' },
  { id: 'e36', at: '21:30', source: 'email', text: 'Receipt: Uber ride to SFO, $48.20.', label: 'ignore' },
]

/** Fixed digests: the agent speaks only at these times, and every non-trivial event waits for the next one. */
export const DIGEST_TIMES = ['08:00', '12:00', '18:00']

/** Event rules, the way a rules engine would be configured: speak at once when a rule matches. */
export const RULES: { name: string; test: (e: DayEvent) => boolean }[] = [
  { name: 'travel changes', test: (e) => e.source === 'travel' && /delay|cancel|gate change|changed|rebook/i.test(e.text) },
  { name: 'money problems', test: (e) => e.source === 'bank' && /fail|unusual|fraud|declined|overdraft/i.test(e.text) },
  { name: 'school notices', test: (e) => e.source === 'school' },
  { name: 'delivery needs you', test: (e) => e.source === 'delivery' && /signature|attempted|pick up/i.test(e.text) },
  { name: 'meeting soon', test: (e) => e.source === 'calendar' && /starts in|moved/i.test(e.text) },
  { name: 'security', test: (e) => /unlock|sign-in|security|password/i.test(e.text) },
]

export const NOW_QUESTION = 'Should the assistant interrupt the user right now about this event, because it is time-sensitive and needs their action within the next couple of hours?'

export function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Minutes until the next digest after an event (or to end of day). */
export function digestDelay(at: string): number {
  const t = minutes(at)
  const next = DIGEST_TIMES.map(minutes).find((d) => d >= t)
  return (next ?? 24 * 60) - t
}

/** The single screen brief every format renders in the Format Arena. */
export const ARENA_BRIEF =
  'Build a Q3 performance dashboard for Northwind Coffee (212 stores, Jul–Sep 2026): a title with subtitle; ' +
  'three KPI tiles — Revenue $4.82M (+12.4% QoQ), Orders 612k (+6.1%), Avg ticket $7.88 (+5.9%); ' +
  'a revenue-by-region table — Pacific NW $1.64M +18%, California $1.31M +9%, Mountain $0.98M +11%, Texas $0.89M +7%; ' +
  'and two actions: "Drill into Pacific NW" and "Export CSV".'

export const REGIONS = [
  { region: 'Pacific NW', revenue: '$1.64M', qoq: '+18%' },
  { region: 'California', revenue: '$1.31M', qoq: '+9%' },
  { region: 'Mountain', revenue: '$0.98M', qoq: '+11%' },
  { region: 'Texas', revenue: '$0.89M', qoq: '+7%' },
]

/** A UI action surfaced back to the host app (and, in a real agent, to the model). */
export interface UiEvent {
  format: string
  name: string
  detail: unknown
  at: number
}

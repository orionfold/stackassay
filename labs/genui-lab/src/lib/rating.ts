/**
 * A custom primitive composed from UI SDK behaviors (roving focus + change tracking).
 * This is the kind of component an agent would assemble when the library lacks one:
 * the agent supplies names and composition; the behaviors supply keyboard, focus and ARIA.
 * Adapted from the UI SDK "Compose Behaviors" guide.
 */
import { createChange, createRovingFocus, definePrimitive, type ChangeDetails } from '@ui-sdk/core'

export type RatingOptions = {
  value?: number
  defaultValue?: number
  onValueChange?: (value: number, details: ChangeDetails<'item-press' | 'list-navigation'>) => void
}

export const rating = definePrimitive({
  name: 'rating',
  options: { value: 'number', defaultValue: 'number', onValueChange: 'callback' },
  controlled: ['value'],
  state: (options: RatingOptions) => ({
    value: options.value ?? options.defaultValue ?? 0,
    focused: null as string | null,
  }),
  sync: (options) => (options.value === undefined ? {} : { value: options.value }),
  api: (context) => {
    const change = createChange(context)
    const roving = createRovingFocus(context, {
      slot: 'star',
      key: 'focused',
      remember: false,
      preferred: (star) => Number(star.key) === context.store.get().value,
      claims: (state, star) => (state.value ? Number(star.key) === state.value : star.key === '1'),
      orientation: () => 'both',
      loop: () => true,
    })
    return {
      roving,
      rate: (value: number, event?: Event) => change('value', value, { reason: 'item-press', event }),
      keydown(event: KeyboardEvent, el: HTMLElement) {
        const moved = roving.keydown(event, el)
        if (moved) change('value', Number(moved.key), { reason: 'list-navigation', event })
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: 'radiogroup' }) }),
    star: slot<{ value: string }>({
      props: { value: 'string' },
      attrs: (state, part) => ({
        type: 'button',
        role: 'radio',
        'aria-checked': String(Number(part.key) === state.value),
        tabindex: part.api.roving.tabIndex(state, part),
        'data-filled': Number(part.key) <= state.value ? '' : undefined,
      }),
      press: ({ api, key }, event) => api.rate(Number(key), event),
      on: {
        keydown: (event, { el, api }) => {
          if (el) api.keydown(event, el)
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
  agent: { actions: ['rate'] }, // must stay last for type inference
})

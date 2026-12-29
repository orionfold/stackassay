/**
 * Reference screens for Experiment 2, written once against the neutral catalog. The same spec is rendered by every
 * design system, so any difference in accessibility, size or look comes from the system, not the spec.
 */
import type { Spec } from '@json-render/core'

type El = { type: string; props: Record<string, unknown>; children?: string[] }
const spec = (root: string, elements: Record<string, El>): Spec => ({ root, elements: Object.fromEntries(Object.entries(elements).map(([k, v]) => [k, { children: [], ...v }])) }) as Spec

export interface ReferenceScreen { id: string; title: string; spec: Spec }

export const SCREENS: ReferenceScreen[] = [
  {
    id: 'settings',
    title: 'Repository settings',
    spec: spec('page', {
      page: { type: 'Page', props: { title: 'General settings', description: 'Name, visibility and features for octo-org/website.' }, children: ['form', 'danger'] },
      form: { type: 'Card', props: { title: 'Repository' }, children: ['name', 'branch', 'features', 'save'] },
      name: { type: 'TextInput', props: { label: 'Repository name', placeholder: null, value: 'website' } },
      branch: { type: 'Select', props: { label: 'Default branch', options: ['main', 'develop', 'release'] } },
      features: { type: 'Stack', props: { direction: 'vertical', gap: 'sm' }, children: ['wiki', 'issues'] },
      wiki: { type: 'Checkbox', props: { label: 'Wikis', checked: true } },
      issues: { type: 'Checkbox', props: { label: 'Issues', checked: false } },
      save: { type: 'Button', props: { label: 'Save changes', variant: 'primary' } },
      danger: { type: 'Card', props: { title: 'Danger zone' }, children: ['dtext', 'delete'] },
      dtext: { type: 'Text', props: { text: 'Deleting a repository cannot be undone.', tone: 'muted' } },
      delete: { type: 'Button', props: { label: 'Delete this repository', variant: 'danger' } },
    }),
  },
  {
    id: 'pull-request',
    title: 'Pull request summary',
    spec: spec('page', {
      page: { type: 'Page', props: { title: 'Add rate limiting to the public API #4821', description: null }, children: ['meta', 'stats', 'checks', 'actions'] },
      meta: { type: 'Stack', props: { direction: 'horizontal', gap: 'sm' }, children: ['state', 'avatar', 'who'] },
      state: { type: 'Badge', props: { text: 'Open', tone: 'success' } },
      avatar: { type: 'Avatar', props: { name: 'Mona Lisa' } },
      who: { type: 'Text', props: { text: 'Mona Lisa wants to merge 6 commits into main from rate-limit', tone: 'muted' } },
      stats: { type: 'Table', props: { caption: 'Changes', columns: ['Commits', 'Files changed', 'Comments'], rows: [['6', '14', '23']] } },
      checks: { type: 'Banner', props: { tone: 'success', title: 'All checks have passed', body: '12 successful checks' } },
      actions: { type: 'Stack', props: { direction: 'horizontal', gap: 'sm' }, children: ['merge', 'files'] },
      merge: { type: 'Button', props: { label: 'Merge pull request', variant: 'primary' } },
      files: { type: 'Link', props: { text: 'View files changed', href: '#files' } },
    }),
  },
  {
    id: 'usage',
    title: 'Usage meter',
    spec: spec('page', {
      page: { type: 'Page', props: { title: 'Actions usage', description: 'Billing cycle Nov 1 – Nov 30' }, children: ['card'] },
      card: { type: 'Card', props: { title: null }, children: ['h', 'bar', 'table', 'limit'] },
      h: { type: 'Heading', props: { text: 'Minutes used', level: '2' } },
      bar: { type: 'ProgressBar', props: { label: '2,160 of 3,000 minutes', value: 72 } },
      table: { type: 'Table', props: { caption: 'Usage by runner', columns: ['Runner', 'Minutes', 'Multiplier'], rows: [['Linux', '1,420', '1×'], ['Windows', '480', '2×'], ['macOS', '260', '10×']] } },
      limit: { type: 'Link', props: { text: 'Set spending limit', href: '#limit' } },
    }),
  },
  {
    id: 'deployments',
    title: 'Deployment status',
    spec: spec('page', {
      page: { type: 'Page', props: { title: 'Deployments', description: null }, children: ['ok', 'warn', 'fail', 'env'] },
      ok: { type: 'Banner', props: { tone: 'success', title: 'Deployed to production', body: '2 minutes ago by github-actions' } },
      warn: { type: 'Banner', props: { tone: 'warning', title: 'Staging is 14 commits behind', body: null } },
      fail: { type: 'Banner', props: { tone: 'critical', title: 'Preview build failed', body: 'Error in step “Build site”.' } },
      env: { type: 'Card', props: { title: 'Environments' }, children: ['row1', 'row2'] },
      row1: { type: 'Stack', props: { direction: 'horizontal', gap: 'sm' }, children: ['prod', 'prodb'] },
      prod: { type: 'Text', props: { text: 'production', tone: null } },
      prodb: { type: 'Badge', props: { text: 'Active', tone: 'success' } },
      row2: { type: 'Stack', props: { direction: 'horizontal', gap: 'sm' }, children: ['stg', 'stgb'] },
      stg: { type: 'Text', props: { text: 'staging', tone: null } },
      stgb: { type: 'Badge', props: { text: 'Behind', tone: 'attention' } },
    }),
  },
]

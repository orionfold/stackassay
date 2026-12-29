/** UI briefs for a GitHub-like product, so Primer is the natural system. Each names what a good answer contains. */
export interface Brief { id: string; title: string; text: string }

export const BRIEFS: Brief[] = [
  { id: 'danger-zone', title: 'Danger zone', text: 'A repository settings “Danger zone” section: three rows (change visibility, transfer ownership, delete this repository), each with a one-line explanation and a button on the right; the delete button is destructive.' },
  { id: 'pr-summary', title: 'Pull request summary', text: 'A pull request summary card: title, state label (Open), author avatar and name, branch names (feature → main), counts of commits, files changed and comments, and a primary “Merge pull request” button.' },
  { id: 'notifications', title: 'Notifications list', text: 'A notifications inbox list: five items, each with a repository name, a title, a reason (mention, review requested, assigned), a relative time, and an unread marker on two of them; a “Mark all as read” button at the top.' },
  { id: 'issue-filters', title: 'Issue filter bar', text: 'An issue list filter bar: a search input prefilled with “is:open is:issue”, a Labels menu button, a Sort menu button, a segmented control for Open (128) and Closed (2,041), and a green “New issue” button.' },
  { id: 'deploy-banner', title: 'Deployment banners', text: 'Three stacked status banners for deployments: one success (deployed to production 2 minutes ago), one warning (staging is 14 commits behind), one critical (preview build failed, with a “View logs” link).' },
  { id: 'profile-card', title: 'Profile card', text: 'A user profile hover card: avatar, display name, handle, a short bio, location and company with icons, follower and following counts, and a Follow button.' },
  { id: 'usage-meter', title: 'Usage meter', text: 'A billing usage panel for Actions minutes: a heading, a progress bar at 72% (2,160 of 3,000 minutes), a small table of usage by runner type (Linux, Windows, macOS), and a “Set spending limit” link.' },
  { id: 'empty-state', title: 'Empty state', text: 'An empty state for a repository with no issues: an icon, a heading “Welcome to issues!”, one sentence of explanation, a primary “New issue” button and a secondary “Learn more” link.' },
]

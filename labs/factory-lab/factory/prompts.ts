/** The prompts each factory role gets. The ticket is the only thing that changes between tasks and levels. */
export const TEST_RULE = 'Add or update `unittest` tests under tests/ that cover the change, and make sure `python3 -m unittest discover -s tests` passes before you finish.'

export const PROMPTS = {
  single: (ticket: string) => `Ticket:\n${ticket}\n\nImplement this ticket in this repository. ${TEST_RULE}`,
  plan: (ticket: string) =>
    `You are the planner in a software factory. Ticket:\n${ticket}\n\nRead the repository, its code and its docs, and write SPEC.md for the builder: the exact behaviour to implement, every rule from the docs that applies, the edge cases, the files to change and the tests to add. Write only SPEC.md; do not change any other file.`,
  build: (ticket: string) => `Ticket:\n${ticket}\n\nThe planner wrote SPEC.md for this ticket. Implement it in this repository. ${TEST_RULE} Do not edit SPEC.md.`,
  review: (ticket: string) =>
    `You are the reviewer in a software factory. Ticket:\n${ticket}\n\nSPEC.md is the plan and CHANGES.diff is the builder's change. Check the change against the ticket, the spec and the repository's docs, and run the tests. Then write REVIEW.md: the first line must be exactly APPROVE or REQUEST CHANGES, followed by a list of concrete problems (file, what is wrong, what it should do). Write only REVIEW.md; do not change any other file.`,
  fix: (ticket: string) => `Ticket:\n${ticket}\n\nThe reviewer asked for changes in REVIEW.md. Fix every problem it lists in this repository. ${TEST_RULE} Do not edit REVIEW.md or SPEC.md.`,
}

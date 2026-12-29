import gen from './roles.gen.json'
import type { Role } from './roles'

/** Every role in full: each line, its quote and its source. Only a role's own page loads this (`registerRoleDocs`). */
export const ROLE_DOCS = (gen as unknown as { roles: Role[] }).roles

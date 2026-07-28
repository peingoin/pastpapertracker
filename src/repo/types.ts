import type { AttemptStatus, GradeBoundary } from '@/data/ib/types'

export interface AuthUser {
  id: string
  email: string
  displayName: string | null
}

export interface TopicLoss {
  topicId: string
  marksLost: number
}

export interface Attempt {
  id: string
  examPaperId: string
  /** ISO date, yyyy-mm-dd */
  attemptedOn: string
  rawScore: number | null
  maxMarks: number
  durationSeconds: number | null
  wasTimed: boolean
  /** null when untimed. */
  completedInTime: boolean | null
  status: AttemptStatus
  notes: string
  flaggedForRedo: boolean
  topicLosses: TopicLoss[]
  createdAt: string
  updatedAt: string
}

export type AttemptInput = Omit<Attempt, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }

/**
 * An intention to sit a paper on a given day. Deliberately separate from an
 * Attempt: a plan is something you mean to do, an attempt is something you did.
 * Completion is derived — a plan counts as done once any attempt exists for its
 * paper — so there is no second piece of state to keep in sync.
 */
export interface Plan {
  id: string
  examPaperId: string
  /** ISO date, yyyy-mm-dd, local calendar day. */
  plannedFor: string
  note: string
  createdAt: string
  updatedAt: string
}

export type PlanInput = Omit<Plan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }

export interface UserSettings {
  theme: 'dark' | 'light'
  /** Subject ids the student actually takes. */
  enabledSubjects: string[]
  targetGrades: Record<string, number>
  /** Overrides on top of DEFAULT_BOUNDARIES. */
  boundaries: Record<string, GradeBoundary[]>
}

export interface ExportBundle {
  /** v1 had no plans; importAll accepts it and treats plans as empty. */
  version: 1 | 2
  exportedAt: string
  settings: UserSettings
  attempts: Attempt[]
  plans?: Plan[]
}

export interface Repo {
  readonly kind: 'mock' | 'supabase'

  getUser(): Promise<AuthUser | null>
  onAuthChange(cb: (user: AuthUser | null) => void): () => void
  signInWithPassword(email: string, password: string): Promise<AuthUser>
  signUpWithPassword(email: string, password: string): Promise<AuthUser | null>
  signInWithMagicLink(email: string): Promise<void>
  signOut(): Promise<void>

  listAttempts(): Promise<Attempt[]>
  saveAttempt(input: AttemptInput): Promise<Attempt>
  deleteAttempt(id: string): Promise<void>

  listPlans(): Promise<Plan[]>
  savePlan(input: PlanInput): Promise<Plan>
  deletePlan(id: string): Promise<void>

  getSettings(): Promise<UserSettings>
  saveSettings(settings: UserSettings): Promise<UserSettings>

  exportAll(): Promise<ExportBundle>
  importAll(bundle: ExportBundle): Promise<void>
}

export const DEFAULT_ENABLED_SUBJECTS = [
  'english-lit-hl',
  'french-b-sl',
  'economics-hl',
  'chemistry-hl',
  'physics-sl',
  'math-aa-sl',
]

export function defaultSettings(): UserSettings {
  return {
    theme: 'dark',
    enabledSubjects: [...DEFAULT_ENABLED_SUBJECTS],
    targetGrades: Object.fromEntries(DEFAULT_ENABLED_SUBJECTS.map((s) => [s, 7])),
    boundaries: {},
  }
}

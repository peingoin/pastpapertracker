import { DEFAULT_GRADE_COLORS } from '@/data/ib/gradeColors'
import type { GradeBoundary, GradeColors } from '@/data/ib/types'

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
  /**
   * subjectId -> grade -> hex. Chosen during onboarding and editable in
   * Settings. Held per subject rather than per account because a student
   * reading the grid across six subjects at once is reading six different
   * target grades; a 5 that is a triumph in one subject is a problem in
   * another. Missing subjects and missing grades fall back to the defaults,
   * so this can be sparse and an unconfigured account still renders.
   */
  gradeColors: Record<string, GradeColors>
  /**
   * Whether this account has picked its subjects yet. Read-only as far as the
   * UI is concerned: `saveSettings` ignores it, and `completeOnboarding` is the
   * only thing that turns it on. Keeping it out of `saveSettings` stops an
   * ordinary settings edit — a theme toggle — from claiming to be the moment
   * the student chose their courses.
   */
  onboarded: boolean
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

  /**
   * Enrol the account in exactly these subjects, store the grade colours
   * picked alongside them, and mark it onboarded. One call rather than a
   * saveSettings, because it is the only write that may flip `onboarded`, and
   * because a half-applied version of it — subjects saved but the flag missed
   * — would loop the student back to the picker.
   */
  completeOnboarding(
    subjectIds: string[],
    gradeColors: Record<string, GradeColors>,
  ): Promise<UserSettings>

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
    gradeColors: Object.fromEntries(
      DEFAULT_ENABLED_SUBJECTS.map((s) => [s, { ...DEFAULT_GRADE_COLORS }]),
    ),
    // The picker decides this; the defaults above only exist so that an error
    // path renders a populated app rather than a blank one.
    onboarded: false,
  }
}

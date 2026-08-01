import { normalizeGradeColors } from '@/data/ib/gradeColors'
import {
  defaultSettings,
  type Attempt,
  type AttemptInput,
  type AuthUser,
  type ExportBundle,
  type Plan,
  type PlanInput,
  type Repo,
  type UserSettings,
} from './types'

/**
 * localStorage-backed adapter used when no Supabase project is configured.
 * Lets the whole UI run and be polished before credentials exist, and doubles
 * as an offline demo. Same shape as the real adapter, so swapping is a no-op
 * for every component above this seam.
 */

const KEY_USER = 'ppt.mock.user'
const KEY_ATTEMPTS = 'ppt.mock.attempts'
const KEY_SETTINGS = 'ppt.mock.settings'
const KEY_PLANS = 'ppt.mock.plans'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* quota or private mode — the UI keeps working, data just won't persist */
  }
}

const listeners = new Set<(u: AuthUser | null) => void>()

function emit(user: AuthUser | null) {
  for (const cb of listeners) cb(user)
}

function nowIso() {
  return new Date().toISOString()
}

function uid() {
  return crypto.randomUUID()
}

export const mockRepo: Repo = {
  kind: 'mock',

  async getUser() {
    return read<AuthUser | null>(KEY_USER, null)
  },

  onAuthChange(cb) {
    listeners.add(cb)
    return () => listeners.delete(cb)
  },

  async signInWithPassword(email) {
    const user: AuthUser = { id: 'local-user', email, displayName: email.split('@')[0] }
    write(KEY_USER, user)
    emit(user)
    return user
  },

  async signUpWithPassword(email) {
    return this.signInWithPassword(email, '')
  },

  async signInWithMagicLink(email) {
    await this.signInWithPassword(email, '')
  },

  async signOut() {
    write(KEY_USER, null)
    emit(null)
  },

  async listAttempts() {
    return read<Attempt[]>(KEY_ATTEMPTS, [])
  },

  async saveAttempt(input: AttemptInput) {
    const all = read<Attempt[]>(KEY_ATTEMPTS, [])
    const existingIndex = input.id ? all.findIndex((a) => a.id === input.id) : -1

    if (existingIndex >= 0) {
      const updated: Attempt = {
        ...all[existingIndex],
        ...input,
        id: all[existingIndex].id,
        updatedAt: nowIso(),
      }
      all[existingIndex] = updated
      write(KEY_ATTEMPTS, all)
      return updated
    }

    const created: Attempt = {
      ...input,
      id: input.id ?? uid(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    all.push(created)
    write(KEY_ATTEMPTS, all)
    return created
  },

  async deleteAttempt(id) {
    write(
      KEY_ATTEMPTS,
      read<Attempt[]>(KEY_ATTEMPTS, []).filter((a) => a.id !== id),
    )
  },

  async listPlans() {
    return read<Plan[]>(KEY_PLANS, [])
  },

  async savePlan(input: PlanInput) {
    const all = read<Plan[]>(KEY_PLANS, [])
    const idx = input.id ? all.findIndex((p) => p.id === input.id) : -1

    if (idx >= 0) {
      const updated: Plan = { ...all[idx], ...input, id: all[idx].id, updatedAt: nowIso() }
      all[idx] = updated
      write(KEY_PLANS, all)
      return updated
    }

    const created: Plan = {
      ...input,
      id: input.id ?? uid(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    all.push(created)
    write(KEY_PLANS, all)
    return created
  },

  async deletePlan(id) {
    write(
      KEY_PLANS,
      read<Plan[]>(KEY_PLANS, []).filter((p) => p.id !== id),
    )
  },

  async getSettings() {
    // Merged over the defaults rather than returned raw: a bundle written by an
    // older version, or a half-written record, would otherwise be missing keys
    // the UI reads unconditionally and take the whole app down on load.
    const stored = read<Partial<UserSettings> | null>(KEY_SETTINGS, null)
    // Nothing stored at all is a browser that has never used the app, so it
    // goes through the picker. A record written before onboarding existed
    // belongs to someone already mid-year — treat it as done rather than
    // interrupting them to re-choose subjects they picked months ago.
    if (!stored) return defaultSettings()
    const base = defaultSettings()
    // Per subject, so a record written before colours existed still renders:
    // each stored subject is topped up from the defaults rather than trusted
    // to be complete.
    const gradeColors: UserSettings['gradeColors'] = {}
    for (const id of stored.enabledSubjects ?? base.enabledSubjects) {
      gradeColors[id] = normalizeGradeColors(stored.gradeColors?.[id])
    }
    return { ...base, ...stored, gradeColors, onboarded: stored.onboarded ?? true }
  },

  async saveSettings(settings) {
    // `onboarded` is not the caller's to set — completeOnboarding owns it.
    const next: UserSettings = { ...settings, onboarded: (await this.getSettings()).onboarded }
    write(KEY_SETTINGS, next)
    return next
  },

  async completeOnboarding(subjectIds, gradeColors) {
    const current = await this.getSettings()
    const next: UserSettings = {
      ...current,
      enabledSubjects: [...subjectIds],
      // Every subject needs a target or the grade estimate has nothing to
      // compare against. Existing targets win, so re-running this is harmless.
      targetGrades: Object.fromEntries(
        subjectIds.map((id) => [id, current.targetGrades[id] ?? 7]),
      ),
      gradeColors: Object.fromEntries(
        subjectIds.map((id) => [id, normalizeGradeColors(gradeColors[id])]),
      ),
      onboarded: true,
    }
    write(KEY_SETTINGS, next)
    return next
  },

  async exportAll() {
    return {
      version: 2,
      exportedAt: nowIso(),
      settings: await this.getSettings(),
      attempts: await this.listAttempts(),
      plans: await this.listPlans(),
    }
  },

  async importAll(bundle: ExportBundle) {
    write(KEY_SETTINGS, bundle.settings)
    write(KEY_ATTEMPTS, bundle.attempts)
    write(KEY_PLANS, bundle.plans ?? [])
  },
}

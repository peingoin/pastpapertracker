import { supabase } from '@/lib/supabase'
import { DEFAULT_GRADE_COLORS, GRADES, normalizeGradeColors } from '@/data/ib/gradeColors'
import type { Grade, GradeColors } from '@/data/ib/types'
import {
  defaultSettings,
  type Attempt,
  type AttemptInput,
  type ExportBundle,
  type Plan,
  type PlanInput,
  type Repo,
  type UserSettings,
} from './types'

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

interface AttemptRow {
  id: string
  exam_paper_id: string
  attempted_on: string
  raw_score: number | null
  max_marks: number
  duration_seconds: number | null
  was_timed: boolean
  completed_in_time: boolean | null
  notes: string | null
  flagged_for_redo: boolean
  created_at: string
  updated_at: string
  attempt_topic_losses?: { topic_id: string; marks_lost: number }[]
}

function toAttempt(row: AttemptRow): Attempt {
  return {
    id: row.id,
    examPaperId: row.exam_paper_id,
    attemptedOn: row.attempted_on,
    rawScore: row.raw_score,
    maxMarks: row.max_marks,
    durationSeconds: row.duration_seconds,
    wasTimed: row.was_timed,
    completedInTime: row.completed_in_time,
    notes: row.notes ?? '',
    flaggedForRedo: row.flagged_for_redo,
    topicLosses: (row.attempt_topic_losses ?? []).map((t) => ({
      topicId: t.topic_id,
      marksLost: t.marks_lost,
    })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

interface PlanRow {
  id: string
  exam_paper_id: string
  planned_for: string
  note: string | null
  created_at: string
  updated_at: string
}

function toPlan(row: PlanRow): Plan {
  return {
    id: row.id,
    examPaperId: row.exam_paper_id,
    plannedFor: row.planned_for,
    note: row.note ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function requireUserId(): Promise<string> {
  const { data } = await client().auth.getUser()
  if (!data.user) throw new Error('Not signed in')
  return data.user.id
}


/**
 * Only grades that differ from the default are stored, and the rest are
 * deleted — so a student who resets a subject to defaults leaves no rows
 * behind, and a later change to DEFAULT_GRADE_COLORS reaches them rather than
 * being pinned by a copy of the old value.
 */
async function writeGradeColours(
  db: ReturnType<typeof client>,
  userId: string,
  gradeColors: Record<string, GradeColors>,
) {
  const rows: { user_id: string; subject_id: string; grade: number; hex: string }[] = []
  for (const [subjectId, colors] of Object.entries(gradeColors)) {
    for (const g of GRADES) {
      if (colors[g] && colors[g] !== DEFAULT_GRADE_COLORS[g]) {
        rows.push({ user_id: userId, subject_id: subjectId, grade: g, hex: colors[g] })
      }
    }
  }

  const subjectIds = Object.keys(gradeColors)
  if (subjectIds.length > 0) {
    // Scoped to the subjects being written, so this never clears a subject the
    // caller did not touch.
    let del = db
      .from('user_grade_colours')
      .delete()
      .eq('user_id', userId)
      .in('subject_id', subjectIds)
    if (rows.length) {
      del = del.not(
        'grade',
        'in',
        `(${[...new Set(rows.map((r) => r.grade))].join(',')})`,
      )
    }
    const { error } = await del
    if (error) throw error
  }

  if (rows.length) {
    const { error } = await db
      .from('user_grade_colours')
      .upsert(rows, { onConflict: 'user_id,subject_id,grade' })
    if (error) throw error
  }
}

export const supabaseRepo: Repo = {
  kind: 'supabase',

  async getUser() {
    const { data } = await client().auth.getUser()
    if (!data.user) return null
    return {
      id: data.user.id,
      email: data.user.email ?? '',
      displayName: (data.user.user_metadata?.display_name as string) ?? null,
    }
  },

  onAuthChange(cb) {
    const { data } = client().auth.onAuthStateChange((_event, session) => {
      cb(
        session?.user
          ? {
              id: session.user.id,
              email: session.user.email ?? '',
              displayName: (session.user.user_metadata?.display_name as string) ?? null,
            }
          : null,
      )
    })
    return () => data.subscription.unsubscribe()
  },

  async signInWithPassword(email, password) {
    const { data, error } = await client().auth.signInWithPassword({ email, password })
    if (error) throw error
    return {
      id: data.user.id,
      email: data.user.email ?? '',
      displayName: (data.user.user_metadata?.display_name as string) ?? null,
    }
  },

  async signUpWithPassword(email, password) {
    const { data, error } = await client().auth.signUp({ email, password })
    if (error) throw error
    // Null when the project requires email confirmation.
    if (!data.user || !data.session) return null
    return {
      id: data.user.id,
      email: data.user.email ?? '',
      displayName: null,
    }
  },

  async signInWithMagicLink(email) {
    const { error } = await client().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw error
  },

  async signOut() {
    const { error } = await client().auth.signOut()
    if (error) throw error
  },

  async listAttempts() {
    const { data, error } = await client()
      .from('attempts')
      .select('*, attempt_topic_losses(topic_id, marks_lost)')
      .order('attempted_on', { ascending: false })
    if (error) throw error
    return (data as AttemptRow[]).map(toAttempt)
  },

  async saveAttempt(input: AttemptInput) {
    const db = client()
    const userId = await requireUserId()

    const payload = {
      ...(input.id ? { id: input.id } : {}),
      user_id: userId,
      exam_paper_id: input.examPaperId,
      attempted_on: input.attemptedOn,
      raw_score: input.rawScore,
      max_marks: input.maxMarks,
      duration_seconds: input.durationSeconds,
      was_timed: input.wasTimed,
      completed_in_time: input.completedInTime,
      notes: input.notes,
      flagged_for_redo: input.flaggedForRedo,
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await db
      .from('attempts')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single()
    if (error) throw error

    const attemptId = (data as AttemptRow).id

    // Topic losses are a small owned set: replace wholesale.
    const { error: delError } = await db
      .from('attempt_topic_losses')
      .delete()
      .eq('attempt_id', attemptId)
    if (delError) throw delError

    const losses = input.topicLosses.filter((t) => t.marksLost > 0)
    if (losses.length) {
      const { error: insError } = await db.from('attempt_topic_losses').insert(
        losses.map((t) => ({
          attempt_id: attemptId,
          user_id: userId,
          topic_id: t.topicId,
          marks_lost: t.marksLost,
        })),
      )
      if (insError) throw insError
    }

    return { ...toAttempt(data as AttemptRow), topicLosses: losses }
  },

  async deleteAttempt(id) {
    const { error } = await client().from('attempts').delete().eq('id', id)
    if (error) throw error
  },

  async listPlans() {
    const { data, error } = await client()
      .from('plans')
      .select('*')
      .order('planned_for', { ascending: true })
    if (error) throw error
    return (data as PlanRow[]).map(toPlan)
  },

  async savePlan(input: PlanInput) {
    const userId = await requireUserId()
    const { data, error } = await client()
      .from('plans')
      .upsert(
        {
          ...(input.id ? { id: input.id } : {}),
          user_id: userId,
          exam_paper_id: input.examPaperId,
          planned_for: input.plannedFor,
          note: input.note,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      )
      .select('*')
      .single()
    if (error) throw error
    return toPlan(data as PlanRow)
  },

  async deletePlan(id) {
    const { error } = await client().from('plans').delete().eq('id', id)
    if (error) throw error
  },

  async getSettings() {
    const db = client()
    const userId = await requireUserId()

    const [{ data: profile }, { data: subs }, { data: bounds }, { data: colours }] =
      await Promise.all([
      db.from('profiles').select('theme, onboarded_at').eq('id', userId).maybeSingle(),
      db.from('user_subjects').select('subject_id, target_grade'),
      db.from('user_grade_boundaries').select('subject_id, grade, lower_pct'),
      db.from('user_grade_colours').select('subject_id, grade, hex'),
    ])

    const base = defaultSettings()
    const enabled = subs?.length ? subs.map((s) => s.subject_id as string) : base.enabledSubjects
    const targets = Object.fromEntries(
      (subs ?? []).map((s) => [s.subject_id as string, (s.target_grade as number) ?? 7]),
    )

    const boundaries: UserSettings['boundaries'] = {}
    for (const row of bounds ?? []) {
      const sid = row.subject_id as string
      ;(boundaries[sid] ??= []).push({
        grade: row.grade as Grade,
        lowerPct: row.lower_pct as number,
      })
    }

    // Sparse on purpose: only grades the student actually changed are stored,
    // and normalizeGradeColors fills the rest from the defaults. A subject with
    // no rows at all therefore still renders, which is what makes the colour
    // step skippable.
    const partial: Record<string, Partial<GradeColors>> = {}
    for (const row of colours ?? []) {
      const sid = row.subject_id as string
      ;(partial[sid] ??= {})[row.grade as Grade] = row.hex as string
    }
    const gradeColors: Record<string, GradeColors> = {}
    for (const sid of enabled) gradeColors[sid] = normalizeGradeColors(partial[sid])

    return {
      theme: (profile?.theme as 'dark' | 'light') ?? base.theme,
      enabledSubjects: enabled,
      targetGrades: { ...base.targetGrades, ...targets },
      boundaries,
      gradeColors,
      onboarded: Boolean(profile?.onboarded_at),
    }
  },

  async saveSettings(settings) {
    const db = client()
    const userId = await requireUserId()

    const { error: pErr } = await db
      .from('profiles')
      .update({ theme: settings.theme })
      .eq('id', userId)
    if (pErr) throw pErr

    const { error: sErr } = await db.from('user_subjects').upsert(
      settings.enabledSubjects.map((subjectId) => ({
        user_id: userId,
        subject_id: subjectId,
        target_grade: settings.targetGrades[subjectId] ?? 7,
      })),
      { onConflict: 'user_id,subject_id' },
    )
    if (sErr) throw sErr

    // Enrolment is the set of rows, so switching a subject off has to remove
    // its row. Upserting alone would leave it enrolled and the toggle would
    // silently revert on the next load. Attempts are untouched — they key off
    // exam_papers, not this table — so turning a subject off hides it rather
    // than destroying anything.
    if (settings.enabledSubjects.length > 0) {
      const keep = `(${settings.enabledSubjects.map((id) => `"${id}"`).join(',')})`
      const { error: dErr } = await db
        .from('user_subjects')
        .delete()
        .eq('user_id', userId)
        .not('subject_id', 'in', keep)
      if (dErr) throw dErr
    }

    const boundaryRows = Object.entries(settings.boundaries).flatMap(([subjectId, list]) =>
      list.map((b) => ({
        user_id: userId,
        subject_id: subjectId,
        grade: b.grade,
        lower_pct: b.lowerPct,
      })),
    )
    if (boundaryRows.length) {
      const { error: bErr } = await db
        .from('user_grade_boundaries')
        .upsert(boundaryRows, { onConflict: 'user_id,subject_id,grade' })
      if (bErr) throw bErr
    }

    await writeGradeColours(db, userId, settings.gradeColors ?? {})

    return settings
  },

  async completeOnboarding(subjectIds, gradeColors) {
    const db = client()
    const userId = await requireUserId()
    if (subjectIds.length === 0) throw new Error('Pick at least one subject to continue')

    const { error: sErr } = await db.from('user_subjects').upsert(
      subjectIds.map((subjectId) => ({
        user_id: userId,
        subject_id: subjectId,
        target_grade: 7,
      })),
      { onConflict: 'user_id,subject_id' },
    )
    if (sErr) throw sErr

    // Accounts created before 0004_onboarding.sql were enrolled in all eight
    // subjects by the old sign-up trigger, so the choice has to be able to
    // remove rows as well as add them.
    const keep = `(${subjectIds.map((id) => `"${id}"`).join(',')})`
    const { error: dErr } = await db
      .from('user_subjects')
      .delete()
      .eq('user_id', userId)
      .not('subject_id', 'in', keep)
    if (dErr) throw dErr

    await writeGradeColours(db, userId, gradeColors)

    // Stamped last, because this is the flag that dismisses the picker. If any
    // step above fails the student lands back on it and picks again, which is
    // recoverable; the reverse order would drop them into an app enrolled in
    // nothing with no obvious way to fix it.
    const { error: pErr } = await db
      .from('profiles')
      .update({ onboarded_at: new Date().toISOString() })
      .eq('id', userId)
    if (pErr) throw pErr

    return this.getSettings()
  },

  async exportAll() {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: await this.getSettings(),
      attempts: await this.listAttempts(),
      plans: await this.listPlans(),
    }
  },

  async importAll(bundle: ExportBundle) {
    await this.saveSettings(bundle.settings)
    for (const attempt of bundle.attempts) {
      await this.saveAttempt(attempt)
    }
    for (const plan of bundle.plans ?? []) {
      await this.savePlan(plan)
    }
  },
}

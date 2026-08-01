/**
 * Emits supabase/seed/catalogue.sql from the same TypeScript modules the app
 * bundles. The catalogue therefore has exactly one source of truth — hand-
 * writing 500 INSERT rows alongside the TS data would guarantee drift.
 *
 *   node scripts/generate-seed.mjs
 *
 * Relies on Node 22.6+ type stripping to import the .ts modules directly.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The app's own imports are extensionless (Vite resolves them); Node's type
// stripping is stricter. Retry with .ts rather than making the source files
// carry extensions purely for this script's benefit.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (specifier.startsWith('.')) return next(`${specifier}.ts`, context)
      throw err
    }
  },
})

const { EXAM_PAPERS } = await import('../src/data/ib/catalogue.ts')
const { SESSIONS } = await import('../src/data/ib/sessions.ts')
const { SUBJECTS } = await import('../src/data/ib/subjects.ts')
const { TOPICS } = await import('../src/data/ib/topics.ts')
const { DEFAULT_BOUNDARIES } = await import('../src/data/ib/boundaries.ts')

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const n = (v) => (v === null || v === undefined ? 'null' : String(v))

function insert(table, columns, rows, conflictKey) {
  if (!rows.length) return ''
  const header = `insert into public.${table} (${columns.join(', ')}) values`
  const body = rows.map((r) => `  (${r.join(', ')})`).join(',\n')
  const tail = `on conflict (${conflictKey}) do update set ${columns
    .filter((c) => !conflictKey.split(', ').includes(c))
    .map((c) => `${c} = excluded.${c}`)
    .join(', ')};`
  return `${header}\n${body}\n${tail}\n`
}

const parts = [
  '-- GENERATED FILE — do not edit by hand.',
  '-- Regenerate with: node scripts/generate-seed.mjs',
  '-- Source of truth: src/data/ib/*.ts',
  '',
  'begin;',
  '',
  insert(
    'subjects',
    ['id', 'code', 'name', 'level', '"group"', 'sort_order'],
    SUBJECTS.map((s) => [q(s.id), q(s.code), q(s.name), q(s.level), n(s.group), n(s.sortOrder)]),
    'id',
  ),
  insert(
    'exam_sessions',
    ['id', 'year', 'month', 'ordinal', 'label'],
    SESSIONS.map((s) => [q(s.id), n(s.year), q(s.month), n(s.ordinal), q(s.label)]),
    'id',
  ),
  insert(
    'topics',
    ['id', 'subject_id', 'code', 'name'],
    TOPICS.map((t) => [q(t.id), q(t.subjectId), q(t.code), q(t.name)]),
    'id',
  ),
  insert(
    'default_grade_boundaries',
    ['subject_id', 'grade', 'lower_pct'],
    Object.entries(DEFAULT_BOUNDARIES).flatMap(([subjectId, list]) =>
      list.map((b) => [q(subjectId), n(b.grade), n(b.lowerPct)]),
    ),
    'subject_id, grade',
  ),
  insert(
    'exam_papers',
    [
      'id',
      'subject_id',
      'session_id',
      'paper_code',
      'paper_name',
      'timezone',
      'max_marks',
      'duration_minutes',
    ],
    EXAM_PAPERS.map((p) => [
      q(p.id),
      q(p.subjectId),
      q(p.sessionId),
      q(p.paperCode),
      q(p.paperName),
      q(p.timezone),
      n(p.maxMarks),
      n(p.durationMinutes),
    ]),
    'id',
  ),
  // Enrolment is chosen at sign-up (0004_onboarding.sql), so this can no
  // longer hand everyone every subject — re-running the seed would put back
  // the subjects a student deliberately left out, and nothing in the app would
  // report it. What it still has to repair is the original failure: an account
  // created before this file was ever run, holding no enrolment at all, which
  // renders as an empty app with no error. That state is now identifiable —
  // onboarded, yet enrolled in nothing — and only it gets the full set.
  '-- Repair accounts that are marked onboarded but hold no enrolment at all',
  '-- (created before this seed was first run). Anyone with even one subject',
  '-- has chosen it and is left exactly as they are.',
  'insert into public.user_subjects (user_id, subject_id)',
  'select p.id, s.id from public.profiles p cross join public.subjects s',
  'where p.onboarded_at is not null',
  '  and not exists (select 1 from public.user_subjects us where us.user_id = p.id)',
  'on conflict (user_id, subject_id) do nothing;',
  '',
  'commit;',
  '',
]

const out = join(root, 'supabase', 'seed', 'catalogue.sql')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, parts.join('\n'), 'utf8')

// Counts are worth printing: they are the cheapest check that the paper-set
// date ranges did what you meant.
const bySubject = {}
for (const p of EXAM_PAPERS) bySubject[p.subjectId] = (bySubject[p.subjectId] ?? 0) + 1

console.log(`Wrote ${out}`)
console.log(`  subjects   ${SUBJECTS.length}`)
console.log(`  sessions   ${SESSIONS.length}`)
console.log(`  topics     ${TOPICS.length}`)
console.log(`  papers     ${EXAM_PAPERS.length}`)
for (const [id, count] of Object.entries(bySubject)) console.log(`    ${id.padEnd(16)} ${count}`)

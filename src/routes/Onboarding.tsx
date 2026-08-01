import { useState } from 'react'
import { EXAM_PAPERS_BY_SUBJECT } from '@/data/ib/catalogue'
import { DEFAULT_GRADE_COLORS, normalizeGradeColors } from '@/data/ib/gradeColors'
import { SUBJECTS, subjectHueStyle, subjectLabel } from '@/data/ib/subjects'
import type { Grade, GradeColors } from '@/data/ib/types'
import { cn } from '@/lib/cn'
import { useCompleteOnboarding } from '@/hooks/useData'
import { Button } from '@/components/ui/Button'
import { GradePalette, isDefaultPalette } from '@/components/settings/GradePalette'

/**
 * First run, in two steps. The account exists but is enrolled in nothing, so
 * this is the one screen between signing up and the app.
 *
 * Step 1 asks the only question the tracker cannot answer for itself — every
 * surface in the app is a projection of the subject list, and a grid showing
 * all eight subjects to someone who takes six is noise they would have to go
 * and clean up.
 *
 * Step 2 asks what the grid should mean. It is prefilled and skippable: the
 * defaults are a sensible reading of red-to-green, and the point of asking at
 * all is that a 5 is a different piece of news in different subjects.
 */

const GROUP_NAMES: Record<number, string> = {
  1: 'Studies in language and literature',
  2: 'Language acquisition',
  3: 'Individuals and societies',
  4: 'Sciences',
  5: 'Mathematics',
}

const GROUPS = [...new Set(SUBJECTS.map((s) => s.group))].sort((a, b) => a - b)

const countPapers = (subjectId: string) => EXAM_PAPERS_BY_SUBJECT[subjectId]?.length ?? 0

export function Onboarding() {
  const complete = useCompleteOnboarding()
  // Starts empty rather than pre-ticked with a typical diploma: a default here
  // is a guess about someone's timetable, and a pre-ticked list is one people
  // click past without reading.
  const [picked, setPicked] = useState<string[]>([])
  const [step, setStep] = useState<'subjects' | 'colours'>('subjects')
  const [error, setError] = useState<string | null>(null)

  /** One palette edited on behalf of every subject, until one is overridden. */
  const [shared, setShared] = useState<GradeColors>({ ...DEFAULT_GRADE_COLORS })
  const [overrides, setOverrides] = useState<Record<string, GradeColors>>({})
  const [expanded, setExpanded] = useState(false)

  const chosen = SUBJECTS.filter((s) => picked.includes(s.id))
  const papers = picked.reduce((sum, id) => sum + countPapers(id), 0)

  const paletteFor = (subjectId: string) => overrides[subjectId] ?? shared

  function toggle(subjectId: string) {
    setError(null)
    setPicked((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId],
    )
  }

  function setSharedGrade(grade: Grade, hex: string) {
    setShared((prev) => ({ ...prev, [grade]: hex }))
  }

  function setOverrideGrade(subjectId: string, grade: Grade, hex: string) {
    setOverrides((prev) => ({
      ...prev,
      // Seeded from the shared palette so editing one grade does not silently
      // reset the other six to the defaults.
      [subjectId]: { ...paletteFor(subjectId), [grade]: hex },
    }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (picked.length === 0) {
      setError('Pick at least one subject to continue.')
      setStep('subjects')
      return
    }
    setError(null)
    try {
      // Stored in SUBJECTS order rather than the order they were clicked, so
      // every list in the app reads in group order from the first render.
      const subjectIds = chosen.map((s) => s.id)
      await complete.mutateAsync({
        subjectIds,
        gradeColors: Object.fromEntries(
          subjectIds.map((id) => [id, normalizeGradeColors(paletteFor(id))]),
        ),
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your subjects. Try again.')
    }
  }

  return (
    <form onSubmit={submit} className="flex min-h-dvh flex-col">
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-center gap-2">
          <svg viewBox="0 0 20 20" className="size-6" aria-hidden>
            <rect x="1" y="3" width="4" height="14" rx="1" className="fill-primary" />
            <rect x="6.5" y="3" width="4" height="14" rx="1" className="fill-primary opacity-70" />
            <rect x="12" y="3" width="4" height="14" rx="1" className="fill-cell-empty" />
          </svg>
          <span className="text-sm font-medium text-muted">Past Paper Tracker</span>
          <span className="tnum ml-auto font-mono text-xs text-faint">
            Step {step === 'subjects' ? 1 : 2} of 2
          </span>
        </div>

        {step === 'colours' ? (
          <ColourStep
            chosen={chosen}
            shared={shared}
            overrides={overrides}
            expanded={expanded}
            paletteFor={paletteFor}
            onToggleExpanded={() => setExpanded((v) => !v)}
            onSharedGrade={setSharedGrade}
            onOverrideGrade={setOverrideGrade}
            onResetShared={() => {
              setShared({ ...DEFAULT_GRADE_COLORS })
              setOverrides({})
            }}
            disabled={complete.isPending}
          />
        ) : (
          <>
            <h1 className="text-xl font-semibold text-ink">Which subjects do you take?</h1>
            <p className="mt-2 max-w-prose text-sm text-muted">
              The coverage grid, the revision queue and the calendar are all built from this
              list. Pick the ones on your diploma — you can change it any time in Settings.
            </p>

            <div className="mt-8 flex flex-col gap-6">
          {GROUPS.map((group) => (
            <fieldset key={group} className="min-w-0">
              <legend className="mb-2 text-xs font-medium tracking-wide text-faint uppercase">
                Group {group} · {GROUP_NAMES[group] ?? ''}
              </legend>
              <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
                {SUBJECTS.filter((s) => s.group === group).map((s) => {
                  const on = picked.includes(s.id)
                  return (
                    <li key={s.id} className="bg-surface">
                      <label
                        className={cn(
                          'flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors',
                          on ? 'bg-primary-quiet' : 'hover:bg-surface-hover',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          disabled={complete.isPending}
                          onChange={() => toggle(s.id)}
                          className="size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
                        />
                        <span
                          aria-hidden
                          style={subjectHueStyle(s.id)}
                          className={cn(
                            'size-3 shrink-0 rounded-sm',
                            on
                              ? 'bg-[oklch(var(--subj-l)_var(--subj-c)_var(--h))]'
                              : 'bg-transparent ring-1 ring-border ring-inset',
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              'block truncate text-base',
                              on ? 'text-ink' : 'text-muted',
                            )}
                          >
                            {subjectLabel(s.id)}
                          </span>
                          <span className="tnum font-mono text-xs text-faint">
                            {s.code} · {countPapers(s.id)} papers
                          </span>
                        </span>
                      </label>
                    </li>
                  )
                })}
                  </ul>
                </fieldset>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Sticky rather than at the end of the page: eight subjects across five
          groups overflow a phone screen, and a Continue button below the fold
          reads as a form with no way to submit it. */}
      <div className="sticky bottom-0 border-t border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <p aria-live="polite" className="text-sm text-muted">
            {picked.length === 0 ? (
              'Nothing selected yet'
            ) : (
              <>
                <span className="tnum font-mono font-semibold text-ink">{picked.length}</span>{' '}
                {picked.length === 1 ? 'subject' : 'subjects'} ·{' '}
                <span className="tnum font-mono">{papers}</span> papers to track
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            {step === 'colours' && (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                disabled={complete.isPending}
                onClick={() => setStep('subjects')}
              >
                Back
              </Button>
            )}
            {step === 'subjects' ? (
              // type="button" matters: a submit here would skip the colour step
              // entirely when the browser treats Enter as a form submission.
              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={picked.length === 0}
                onClick={() => {
                  setError(null)
                  setStep('colours')
                }}
              >
                Next: grade colours
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={complete.isPending}
                disabled={picked.length === 0}
              >
                Start tracking
              </Button>
            )}
          </div>
        </div>
        {error && (
          <div className="mx-auto w-full max-w-2xl px-4 pb-4 sm:px-6">
            <p role="alert" className="rounded-md bg-danger-quiet px-3 py-2 text-sm text-danger">
              {error}
            </p>
          </div>
        )}
      </div>
    </form>
  )
}

function ColourStep({
  chosen,
  shared,
  overrides,
  expanded,
  paletteFor,
  onToggleExpanded,
  onSharedGrade,
  onOverrideGrade,
  onResetShared,
  disabled,
}: {
  chosen: typeof SUBJECTS
  shared: GradeColors
  overrides: Record<string, GradeColors>
  expanded: boolean
  paletteFor: (subjectId: string) => GradeColors
  onToggleExpanded: () => void
  onSharedGrade: (grade: Grade, hex: string) => void
  onOverrideGrade: (subjectId: string, grade: Grade, hex: string) => void
  onResetShared: () => void
  disabled: boolean
}) {
  const customised = Object.keys(overrides).length

  return (
    <>
      <h1 className="text-xl font-semibold text-ink">What should each grade look like?</h1>
      <p className="mt-2 max-w-prose text-sm text-muted">
        Every square on the coverage grid is filled with the colour of the grade that paper
        earned. These defaults are already sensible — change them only if you want to.
      </p>

      <div className="mt-8 rounded-lg border border-border bg-surface p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-ink">Grade colours</h2>
          {(!isDefaultPalette(shared) || customised > 0) && (
            <Button type="button" variant="ghost" size="sm" onClick={onResetShared}>
              Reset to defaults
            </Button>
          )}
        </div>

        <GradePalette
          colors={shared}
          onChange={onSharedGrade}
          disabled={disabled}
          idPrefix="shared"
        />

        <p className="mt-3 text-xs text-muted">
          Applies to all {chosen.length} {chosen.length === 1 ? 'subject' : 'subjects'}
          {customised > 0 && ` except the ${customised} customised below`}.
        </p>
      </div>

      {/* Collapsed by default. Per-subject colour is the reason the palette is
          stored per subject at all, but making 7 × n pickers the first thing
          someone sees turns a one-click step into a chore. */}
      {chosen.length > 1 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
            className="cursor-pointer text-sm text-primary hover:underline"
          >
            {expanded ? 'Hide per-subject colours' : 'Customise per subject'}
          </button>

          {expanded && (
            <ul className="mt-3 flex flex-col gap-px overflow-hidden rounded-lg border border-border">
              {chosen.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 bg-surface px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">{subjectLabel(s.id)}</span>
                    {overrides[s.id] && (
                      <span className="text-2xs text-faint">Customised</span>
                    )}
                  </span>
                  <GradePalette
                    colors={paletteFor(s.id)}
                    onChange={(g, hex) => onOverrideGrade(s.id, g, hex)}
                    disabled={disabled}
                    size="sm"
                    idPrefix={s.id}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

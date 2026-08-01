import { Download, LogOut, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { DEFAULT_BOUNDARIES } from '@/data/ib/boundaries'
import { EXAM_PAPERS_BY_SUBJECT } from '@/data/ib/catalogue'
import { SUBJECTS, subjectHueStyle, subjectLabel } from '@/data/ib/subjects'
import type { Grade, GradeBoundary } from '@/data/ib/types'
import { cn } from '@/lib/cn'
import { boundariesFor, gradeColorsFor } from '@/lib/stats'
import { isLocalMode, repo } from '@/repo'
import type { ExportBundle } from '@/repo/types'
import { useSaveSettings, useTrackerData } from '@/hooks/useData'
import { useTheme } from '@/hooks/useTheme'
import { Page, Section } from '@/components/layout/Page'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { Skeleton } from '@/components/ui/Skeleton'
import { GradePalette, isDefaultPalette } from '@/components/settings/GradePalette'

const GRADES = [7, 6, 5, 4, 3, 2, 1] as const

const countPapers = (subjectId: string) => EXAM_PAPERS_BY_SUBJECT[subjectId]?.length ?? 0

export function Settings() {
  const { settings, isLoading } = useTrackerData()
  const saveSettings = useSaveSettings()
  const { theme, setTheme } = useTheme()
  const toast = useToast()
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  if (isLoading) {
    return (
      <Page title="Settings">
        <Skeleton className="h-64 w-full" />
      </Page>
    )
  }

  /**
   * Kept in SUBJECTS order rather than in the order they were switched on, so
   * the lists below don't reshuffle as you toggle.
   */
  const enabledSubjects = SUBJECTS.filter((s) => settings.enabledSubjects.includes(s.id))

  function toggleSubject(subjectId: string, on: boolean) {
    const next = on
      ? SUBJECTS.filter((s) => settings.enabledSubjects.includes(s.id) || s.id === subjectId).map(
          (s) => s.id,
        )
      : settings.enabledSubjects.filter((id) => id !== subjectId)
    if (next.length === 0) return

    saveSettings.mutate(
      {
        ...settings,
        enabledSubjects: next,
        // A subject switched on for the first time needs a target, or the
        // grade estimate has nothing to compare against.
        targetGrades: {
          ...settings.targetGrades,
          [subjectId]: settings.targetGrades[subjectId] ?? 7,
        },
      },
      {
        onSuccess: () =>
          toast.push({
            tone: 'info',
            title: on ? `${subjectLabel(subjectId)} added` : `${subjectLabel(subjectId)} hidden`,
            detail: on ? undefined : 'Anything logged for it is kept.',
          }),
        // Reported rather than swallowed: the checkbox reverts to whatever the
        // server still holds, so without this the toggle looks like it worked
        // and silently springs back.
        onError: (err) =>
          toast.push({
            tone: 'warning',
            title: `Could not ${on ? 'add' : 'hide'} ${subjectLabel(subjectId)}`,
            detail: err instanceof Error ? err.message : 'The change was not saved.',
          }),
      },
    )
  }

  function updateGradeColor(subjectId: string, grade: Grade, hex: string) {
    saveSettings.mutate({
      ...settings,
      gradeColors: {
        ...settings.gradeColors,
        // Resolved through gradeColorsFor first, so a subject that has never
        // been customised is written as a complete palette rather than a
        // single grade sitting on top of nothing.
        [subjectId]: { ...gradeColorsFor(subjectId, settings), [grade]: hex },
      },
    })
  }

  function resetGradeColors(subjectId: string) {
    const next = { ...settings.gradeColors }
    delete next[subjectId]
    saveSettings.mutate({ ...settings, gradeColors: next })
  }

  function updateBoundary(subjectId: string, grade: number, value: string) {
    const current = boundariesFor(subjectId, settings)
    const next: GradeBoundary[] = current.map((b) =>
      b.grade === grade ? { ...b, lowerPct: Math.max(0, Math.min(100, Number(value) || 0)) } : b,
    )
    saveSettings.mutate({
      ...settings,
      boundaries: { ...settings.boundaries, [subjectId]: next },
    })
  }

  function resetBoundaries(subjectId: string) {
    const next = { ...settings.boundaries }
    delete next[subjectId]
    saveSettings.mutate({ ...settings, boundaries: next })
    toast.push({ tone: 'info', title: 'Boundaries reset to defaults' })
  }

  async function handleExport() {
    setBusy(true)
    try {
      const bundle = await repo.exportAll()
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `past-papers-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.push({ tone: 'success', title: 'Backup downloaded' })
    } finally {
      setBusy(false)
    }
  }

  async function handleImport(file: File) {
    setBusy(true)
    try {
      const bundle = JSON.parse(await file.text()) as ExportBundle
      if (![1, 2].includes(bundle.version) || !Array.isArray(bundle.attempts)) {
        throw new Error('Not a Past Paper Tracker backup')
      }
      await repo.importAll(bundle)
      toast.push({
        tone: 'success',
        title: 'Backup restored',
        detail: `${bundle.attempts.length} attempts imported`,
      })
      window.location.reload()
    } catch (err) {
      toast.push({
        tone: 'warning',
        title: 'Import failed',
        detail: err instanceof Error ? err.message : 'The file could not be read.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page title="Settings">
      <div className="flex flex-col gap-8">
        <Section title="Appearance">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-surface px-4 py-3">
            <div>
              <p className="text-sm font-medium text-ink">Theme</p>
              <p className="text-xs text-muted">
                Dark by default. Your choice overrides the system setting.
              </p>
            </div>
            <Select
              value={theme}
              onChange={(e) => {
                const next = e.target.value as 'dark' | 'light'
                setTheme(next)
                saveSettings.mutate({ ...settings, theme: next })
              }}
              className="h-10 w-32 shrink-0 text-sm"
              aria-label="Theme"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </Select>
          </div>
        </Section>

        <Section title="Subjects">
          <p className="-mt-1 text-sm text-muted">
            Only the subjects you take. Switching one off hides it from the grid, the queue and
            the calendar — anything you have already logged for it is kept, and comes back if you
            switch it on again.
          </p>
          <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
            {SUBJECTS.map((s) => {
              const on = settings.enabledSubjects.includes(s.id)
              // Every surface is driven by this list, so an empty one leaves
              // the whole app blank with no way back except Settings.
              const isLast = on && settings.enabledSubjects.length === 1
              return (
                <li key={s.id} className="bg-surface">
                  <label
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 transition-colors',
                      isLast ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-surface-hover',
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={isLast || saveSettings.isPending}
                      onChange={(e) => toggleSubject(s.id, e.target.checked)}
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
                        {s.code} · group {s.group} · {countPapers(s.id)} papers
                      </span>
                    </span>
                    {isLast && (
                      <span className="shrink-0 text-xs text-faint">keep at least one</span>
                    )}
                  </label>
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title="Grade colours">
          <p className="-mt-1 text-sm text-muted">
            Every square on the coverage grid is filled with the colour of the grade that paper
            earned. Papers you have logged but not scored stay a neutral grey, and anything
            flagged for a redo gets a dark red outline on top of its colour.
          </p>
          <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
            {enabledSubjects.map((s) => {
              const colors = gradeColorsFor(s.id, settings)
              return (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-3 bg-surface px-4 py-3"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ink">{subjectLabel(s.id)}</span>
                    {!isDefaultPalette(colors) && (
                      <button
                        type="button"
                        onClick={() => resetGradeColors(s.id)}
                        className="cursor-pointer text-2xs text-primary hover:underline"
                      >
                        Reset to defaults
                      </button>
                    )}
                  </span>
                  <GradePalette
                    colors={colors}
                    onChange={(g, hex) => updateGradeColor(s.id, g, hex)}
                    disabled={saveSettings.isPending}
                    size="sm"
                    idPrefix={`settings-${s.id}`}
                  />
                </li>
              )
            })}
          </ul>
        </Section>

        <Section title="Target grades">
          <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
            {enabledSubjects.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-4 bg-surface px-4 py-2.5"
              >
                <label htmlFor={`target-${s.id}`} className="min-w-0 truncate text-sm text-ink">
                  {subjectLabel(s.id)}
                </label>
                <Select
                  id={`target-${s.id}`}
                  value={settings.targetGrades[s.id] ?? 7}
                  onChange={(e) =>
                    saveSettings.mutate({
                      ...settings,
                      targetGrades: { ...settings.targetGrades, [s.id]: Number(e.target.value) },
                    })
                  }
                  className="h-9 w-20 shrink-0 text-sm"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Grade boundaries">
          <p className="-mt-1 text-sm text-muted">
            These are estimates, not published figures — real boundaries shift every session. Every
            grade shown in the app carries an <em>est.</em> marker for that reason. Edit any row to
            match the boundaries your school uses.
          </p>
          <div className="flex flex-col gap-3">
            {enabledSubjects.map((s) => {
              const rows = boundariesFor(s.id, settings)
              const overridden = Boolean(settings.boundaries[s.id])
              return (
                <details
                  key={s.id}
                  className="overflow-hidden rounded-lg border border-border bg-surface"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm text-ink hover:bg-surface-hover">
                    <span>{subjectLabel(s.id)}</span>
                    <span className="text-xs text-muted">
                      {overridden ? 'Customised' : 'Defaults'} · 7 at{' '}
                      <span className="tnum font-mono">
                        {rows.find((r) => r.grade === 7)?.lowerPct}%
                      </span>
                    </span>
                  </summary>
                  <div className="border-t border-border px-4 py-3">
                    <div className="flex flex-wrap gap-3">
                      {GRADES.map((g) => (
                        <label key={g} className="flex flex-col gap-1">
                          <span className="text-xs text-muted">Grade {g}</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={rows.find((r) => r.grade === g)?.lowerPct ?? 0}
                              onChange={(e) => updateBoundary(s.id, g, e.target.value)}
                              className="tnum h-9 w-16 rounded-md border border-border bg-surface px-2 text-center font-mono text-sm text-ink"
                            />
                            <span className="text-xs text-muted">%</span>
                          </div>
                        </label>
                      ))}
                    </div>
                    {overridden && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="mt-3"
                        onClick={() => resetBoundaries(s.id)}
                      >
                        Reset to defaults (
                        {DEFAULT_BOUNDARIES[s.id]?.find((b) => b.grade === 7)?.lowerPct}% for a 7)
                      </Button>
                    )}
                  </div>
                </details>
              )
            })}
          </div>
        </Section>

        <Section title="Your data">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface px-4 py-4">
            <p className="text-sm text-muted">
              {isLocalMode
                ? 'Running in local mode — everything is stored in this browser only. Export a backup before clearing site data or switching devices.'
                : 'Signed in and syncing to your Supabase account. An export is still worth keeping.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={handleExport}
                loading={busy}
                iconLeft={<Download aria-hidden className="size-4" />}
              >
                Export JSON
              </Button>
              <Button
                variant="secondary"
                onClick={() => fileInput.current?.click()}
                disabled={busy}
                iconLeft={<Upload aria-hidden className="size-4" />}
              >
                Import backup
              </Button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleImport(file)
                  e.target.value = ''
                }}
              />
            </div>
          </div>

          <Button
            variant="ghost"
            onClick={() => repo.signOut()}
            iconLeft={<LogOut aria-hidden className="size-4" />}
            className="self-start text-danger hover:bg-danger-quiet hover:text-danger"
          >
            Sign out
          </Button>
        </Section>
      </div>
    </Page>
  )
}

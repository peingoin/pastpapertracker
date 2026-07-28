import { Download, LogOut, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { DEFAULT_BOUNDARIES } from '@/data/ib/boundaries'
import { SUBJECTS, subjectLabel } from '@/data/ib/subjects'
import type { GradeBoundary } from '@/data/ib/types'
import { boundariesFor } from '@/lib/stats'
import { isLocalMode, repo } from '@/repo'
import type { ExportBundle } from '@/repo/types'
import { useSaveSettings, useTrackerData } from '@/hooks/useData'
import { useTheme } from '@/hooks/useTheme'
import { Page, Section } from '@/components/layout/Page'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { Skeleton } from '@/components/ui/Skeleton'

const GRADES = [7, 6, 5, 4, 3, 2, 1] as const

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
      if (bundle.version !== 1 || !Array.isArray(bundle.attempts)) {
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

        <Section title="Target grades">
          <ul className="flex flex-col gap-px overflow-hidden rounded-lg border border-border">
            {SUBJECTS.map((s) => (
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
            {SUBJECTS.map((s) => {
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

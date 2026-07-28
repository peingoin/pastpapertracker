import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EXAM_PAPER_BY_ID } from '@/data/ib/catalogue'
import type { ExamPaper } from '@/data/ib/types'
import type { Attempt } from '@/repo/types'

/**
 * Drawer state lives in the URL so a paper is deep-linkable and the browser
 * back button closes the panel rather than leaving the page.
 */
export function usePaperDrawer(attempts: Attempt[]) {
  const [params, setParams] = useSearchParams()
  const [justSavedId, setJustSavedId] = useState<string | null>(null)

  const paperId = params.get('log')
  const paper: ExamPaper | null = paperId ? (EXAM_PAPER_BY_ID.get(paperId) ?? null) : null

  const attempt = useMemo(() => {
    if (!paperId) return null
    const matches = attempts
      .filter((a) => a.examPaperId === paperId)
      .sort((a, b) => (a.attemptedOn < b.attemptedOn ? 1 : -1))
    return matches[0] ?? null
  }, [attempts, paperId])

  const open = useCallback(
    (p: ExamPaper) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.set('log', p.id)
          return next
        },
        { replace: false },
      )
    },
    [setParams],
  )

  const close = useCallback(() => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('log')
        return next
      },
      { replace: true },
    )
  }, [setParams])

  const onSaved = useCallback((id: string) => {
    setJustSavedId(id)
    setTimeout(() => setJustSavedId(null), 600)
  }, [])

  return { paper, attempt, open, close, justSavedId, onSaved }
}

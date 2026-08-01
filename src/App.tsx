import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/Skeleton'
import { ToastProvider } from '@/components/ui/Toast'
import { useAuthUser, useSettings } from '@/hooks/useData'
import { Coverage } from '@/routes/Coverage'
import { ExamMode } from '@/routes/ExamMode'
import { Login } from '@/routes/Login'
import { Onboarding } from '@/routes/Onboarding'
import { Overview } from '@/routes/Overview'
import { PlanCalendar } from '@/routes/PlanCalendar'
import { Queue } from '@/routes/Queue'
import { Settings } from '@/routes/Settings'

// Recharts is ~300 kB and only this route uses it. Splitting it out keeps the
// grid — the page you actually open the app for — fast to first paint.
const SubjectDetail = lazy(() =>
  import('@/routes/SubjectDetail').then((m) => ({ default: m.SubjectDetail })),
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})

function Loading() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <p className="text-sm text-muted">Loading…</p>
    </div>
  )
}

function Gate() {
  const { user, loading } = useAuthUser()
  const settings = useSettings(Boolean(user))

  if (loading) return <Loading />

  if (!user) return <Login />

  // Held here rather than inside the app: routing a half-configured account to
  // the overview would flash an empty grid before the picker replaced it.
  if (settings.isLoading) return <Loading />

  // Gated on data having actually arrived. A failed settings query must fall
  // through to the app — which reports the error properly — rather than strand
  // the student on a picker whose save would fail the same way.
  if (settings.data && !settings.data.onboarded) return <Onboarding />

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Overview />} />
        <Route path="grid" element={<Coverage />} />
        {/* The page was called Coverage until the rename. Kept so anything
            already pointing at the old path — a bookmark, a shared link —
            still lands on the page rather than silently on the overview. */}
        <Route path="coverage" element={<Navigate to="/grid" replace />} />
        <Route
          path="subjects/:subjectId"
          element={
            <Suspense
              fallback={
                <div className="mx-auto max-w-5xl px-4 py-8">
                  <Skeleton className="h-96 w-full" />
                </div>
              }
            >
              <SubjectDetail />
            </Suspense>
          }
        />
        <Route path="plan" element={<PlanCalendar />} />
        <Route path="queue" element={<Queue />} />
        <Route path="exam/:paperId" element={<ExamMode />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <Gate />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  )
}

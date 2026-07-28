import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { Skeleton } from '@/components/ui/Skeleton'
import { ToastProvider } from '@/components/ui/Toast'
import { useAuthUser } from '@/hooks/useData'
import { Coverage } from '@/routes/Coverage'
import { ExamMode } from '@/routes/ExamMode'
import { Login } from '@/routes/Login'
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

function Gate() {
  const { user, loading } = useAuthUser()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-muted">Loading…</p>
      </div>
    )
  }

  if (!user) return <Login />

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Overview />} />
        <Route path="coverage" element={<Coverage />} />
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

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useBatches } from '../hooks/useBatches'
import { useStudents } from '../hooks/useStudents'
import { useEnrollments } from '../hooks/useEnrollments'
import { currentPeriodLabel, formatTime } from '../lib/dates'
import { Badge, Card } from '../components/ui'
import type { PaymentRow } from '../lib/database.types'

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
    </Card>
  )
}

export function Dashboard() {
  const { batches, loading: batchesLoading } = useBatches()
  const { students, loading: studentsLoading } = useStudents()
  const { enrollments, loading: enrollmentsLoading } = useEnrollments()
  const [payments, setPayments] = useState<PaymentRow[]>([])

  const periodLabel = currentPeriodLabel()

  useEffect(() => {
    supabase
      .from('payments')
      .select('*')
      .eq('period_covered', periodLabel)
      .then(({ data }) => setPayments(data ?? []))
  }, [periodLabel])

  const today = new Date().getDay()

  const todaysClasses = useMemo(() => {
    return batches
      .filter((b) => b.active)
      .flatMap((b) =>
        b.batch_schedule_slots
          .filter((s) => s.day_of_week === today)
          .map((s) => ({ batch: b, slot: s }))
      )
      .sort((a, b) => a.slot.start_time.localeCompare(b.slot.start_time))
  }, [batches, today])

  const activeEnrollments = enrollments.filter((e) => e.active)
  const paidByEnrollment = new Map<string, number>()
  for (const p of payments) {
    paidByEnrollment.set(p.enrollment_id, (paidByEnrollment.get(p.enrollment_id) ?? 0) + Number(p.amount))
  }
  const pendingEnrollments = activeEnrollments.filter(
    (e) => (paidByEnrollment.get(e.id) ?? 0) < Number(e.fee_amount)
  )

  const loading = batchesLoading || studentsLoading || enrollmentsLoading

  if (loading) return <p className="text-slate-500">Loading dashboard…</p>

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Active students" value={students.filter((s) => s.active).length} />
        <StatCard label="Active batches" value={batches.filter((b) => b.active).length} />
        <StatCard label="Classes today" value={todaysClasses.length} />
        <StatCard label={`Pending fees — ${periodLabel}`} value={pendingEnrollments.length} />
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Today's classes</h2>
        {todaysClasses.length === 0 ? (
          <p className="text-sm text-slate-500">No classes scheduled today.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {todaysClasses.map(({ batch, slot }) => (
              <li key={slot.id} className="flex items-center justify-between gap-4 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{batch.name}</p>
                  <p className="text-xs text-slate-500">
                    {formatTime(slot.start_time)} – {formatTime(slot.end_time)} · {batch.subject}
                  </p>
                </div>
                {batch.meeting_link && (
                  <a
                    href={batch.meeting_link}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-700"
                  >
                    Join {batch.meeting_platform === 'zoom' ? 'Zoom' : batch.meeting_platform === 'google_meet' ? 'Meet' : 'link'}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {pendingEnrollments.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pending fees this month
          </h2>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {pendingEnrollments.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 py-2.5">
                <div>
                  <Link to={`/students/${e.student_id}`} className="text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
                    {e.students.name}
                  </Link>
                  <p className="text-xs text-slate-500">{e.batches.name}</p>
                </div>
                <Badge tone="amber">₹{e.fee_amount}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Badge, Card } from '../components/ui'
import type { AttendanceRow, BatchRow, EnrollmentRow, PaymentRow, StudentRow } from '../lib/database.types'

interface EnrollmentWithBatch extends EnrollmentRow {
  batches: BatchRow
}

export function StudentProfile() {
  const { id } = useParams<{ id: string }>()
  const [student, setStudent] = useState<StudentRow | null>(null)
  const [enrollments, setEnrollments] = useState<EnrollmentWithBatch[]>([])
  const [attendance, setAttendance] = useState<AttendanceRow[]>([])
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    async function load() {
      const [{ data: studentData }, { data: enrollmentData }] = await Promise.all([
        supabase.from('students').select('*').eq('id', id).single(),
        supabase.from('enrollments').select('*, batches(*)').eq('student_id', id),
      ])
      setStudent(studentData)
      const enrolls = (enrollmentData as EnrollmentWithBatch[]) ?? []
      setEnrollments(enrolls)

      const enrollmentIds = enrolls.map((e) => e.id)
      if (enrollmentIds.length > 0) {
        const [{ data: attendanceData }, { data: paymentData }] = await Promise.all([
          supabase.from('attendance').select('*').in('enrollment_id', enrollmentIds),
          supabase.from('payments').select('*').in('enrollment_id', enrollmentIds).order('payment_date', { ascending: false }),
        ])
        setAttendance(attendanceData ?? [])
        setPayments(paymentData ?? [])
      }
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) return <p className="text-slate-500">Loading…</p>
  if (!student) return <p className="text-slate-500">Student not found.</p>

  return (
    <div className="space-y-6">
      <div>
        <Link to="/students" className="text-sm text-teal-700 hover:underline dark:text-teal-400">
          ← Back to students
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{student.name}</h1>
          <Badge tone={student.active ? 'green' : 'slate'}>{student.active ? 'Active' : 'Inactive'}</Badge>
        </div>
        <p className="text-sm text-slate-500">
          {student.grade} · {student.board}
          {student.parent_name && ` · Parent: ${student.parent_name}`}
        </p>
        <p className="text-sm text-slate-500">
          {student.whatsapp_number && `WhatsApp: ${student.whatsapp_number}`}
          {student.email && ` · ${student.email}`}
        </p>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Enrollments</h2>
        {enrollments.length === 0 ? (
          <p className="text-sm text-slate-500">Not enrolled in any batch yet — add this from the Batches page.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {enrollments.map((e) => {
              const enrollAttendance = attendance.filter((a) => a.enrollment_id === e.id)
              const present = enrollAttendance.filter((a) => a.status === 'present' || a.status === 'late').length
              const total = enrollAttendance.filter((a) => a.status !== 'cancelled').length
              const pct = total > 0 ? Math.round((present / total) * 100) : null
              return (
                <li key={e.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{e.batches.name}</p>
                    <p className="text-xs text-slate-500">
                      {e.batches.subject} · ₹{e.fee_amount}/{e.fee_cycle}
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    {pct !== null ? `${pct}% attendance` : 'No attendance yet'}
                    <br />
                    <Badge tone={e.active ? 'green' : 'slate'}>{e.active ? 'Active' : 'Ended'}</Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Payment history</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-slate-500">No payments logged yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <span className="text-slate-600 dark:text-slate-300">
                  {p.payment_date} · {p.period_covered} · {p.mode.replace('_', ' ')}
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100">₹{p.amount}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

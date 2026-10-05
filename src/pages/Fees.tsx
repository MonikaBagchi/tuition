import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useEnrollments } from '../hooks/useEnrollments'
import { Badge, Button, Card, Input, Label, Modal, Select } from '../components/ui'
import { currentPeriodLabel, todayISO } from '../lib/dates'
import type { PaymentMode, PaymentRow } from '../lib/database.types'

export function Fees() {
  const { enrollments, loading } = useEnrollments()
  const [period, setPeriod] = useState(currentPeriodLabel())
  const [payments, setPayments] = useState<PaymentRow[]>([])
  const [filter, setFilter] = useState<'all' | 'pending'>('all')

  const [modalEnrollmentId, setModalEnrollmentId] = useState<string | null>(null)
  const [form, setForm] = useState({ amount: '', payment_date: todayISO(), mode: 'upi' as PaymentMode, notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadPayments(currentPeriod = period) {
    const { data, error } = await supabase.from('payments').select('*').eq('period_covered', currentPeriod)
    if (error) {
      setError(error.message)
      return
    }
    setPayments(data ?? [])
  }

  useEffect(() => {
    let cancelled = false
    supabase
      .from('payments')
      .select('*')
      .eq('period_covered', period)
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setError(error.message)
        else setPayments(data ?? [])
      })
    return () => {
      cancelled = true
    }
  }, [period])

  const activeEnrollments = enrollments.filter((e) => e.active)
  const paidMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of payments) map.set(p.enrollment_id, (map.get(p.enrollment_id) ?? 0) + Number(p.amount))
    return map
  }, [payments])

  const rows = activeEnrollments
    .map((e) => ({ enrollment: e, paidAmount: paidMap.get(e.id) ?? 0 }))
    .filter((r) => (filter === 'pending' ? r.paidAmount < Number(r.enrollment.fee_amount) : true))

  const totalDue = activeEnrollments.reduce((sum, e) => sum + Number(e.fee_amount), 0)
  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount), 0)

  function openLogPayment(enrollmentId: string, feeAmount: number) {
    setModalEnrollmentId(enrollmentId)
    setForm({ amount: String(feeAmount), payment_date: todayISO(), mode: 'upi', notes: '' })
  }

  async function handleSavePayment() {
    if (!modalEnrollmentId || !form.amount) return
    setSaving(true)
    setError(null)
    const { error: insertError } = await supabase.from('payments').insert({
      enrollment_id: modalEnrollmentId,
      amount: Number(form.amount),
      payment_date: form.payment_date,
      mode: form.mode,
      period_covered: period,
      notes: form.notes || null,
    })
    setSaving(false)
    if (insertError) {
      setError(`Could not save payment: ${insertError.message}`)
      return
    }
    setModalEnrollmentId(null)
    await loadPayments()
  }

  if (loading) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Fees</h1>
        <div className="flex items-center gap-2">
          <Input value={period} onChange={(e) => setPeriod(e.target.value)} className="max-w-[10rem]" />
          <Select value={filter} onChange={(e) => setFilter(e.target.value as 'all' | 'pending')} className="w-auto">
            <option value="all">All</option>
            <option value="pending">Pending only</option>
          </Select>
        </div>
      </div>

      {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Expected — {period}</p>
          <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">₹{totalDue}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Collected — {period}</p>
          <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">₹{totalCollected}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Outstanding</p>
          <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">₹{totalDue - totalCollected}</p>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        {rows.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">Nothing to show.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2 font-medium">Student</th>
                <th className="px-4 py-2 font-medium">Batch</th>
                <th className="px-4 py-2 font-medium">Fee</th>
                <th className="px-4 py-2 font-medium">Paid this period</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(({ enrollment: e, paidAmount }) => {
                const isPaid = paidAmount >= Number(e.fee_amount)
                return (
                  <tr key={e.id}>
                    <td className="px-4 py-2.5">
                      <Link to={`/students/${e.student_id}`} className="font-medium text-teal-700 hover:underline dark:text-teal-400">
                        {e.students.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{e.batches.name}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      ₹{e.fee_amount}/{e.fee_cycle}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">₹{paidAmount}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={isPaid ? 'green' : 'amber'}>{isPaid ? 'Paid' : 'Pending'}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button variant="ghost" onClick={() => openLogPayment(e.id, Number(e.fee_amount) - paidAmount)}>
                        Log payment
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={!!modalEnrollmentId} onClose={() => setModalEnrollmentId(null)} title="Log payment">
        <div className="space-y-3">
          <div>
            <Label>Amount</Label>
            <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={form.payment_date}
                onChange={(e) => setForm({ ...form, payment_date: e.target.value })}
              />
            </div>
            <div>
              <Label>Mode</Label>
              <Select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as PaymentMode })}>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Period covered</Label>
            <Input value={period} disabled />
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalEnrollmentId(null)}>
              Cancel
            </Button>
            <Button onClick={handleSavePayment} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

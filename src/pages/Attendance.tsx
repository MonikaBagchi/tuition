import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useBatches } from '../hooks/useBatches'
import { useEnrollments } from '../hooks/useEnrollments'
import { Button, Card, Input, Select } from '../components/ui'
import { todayISO } from '../lib/dates'
import type { AttendanceStatus } from '../lib/database.types'

const STATUS_OPTIONS: AttendanceStatus[] = ['present', 'absent', 'late', 'cancelled']

export function Attendance() {
  const { batches, loading: batchesLoading } = useBatches()
  const { enrollments } = useEnrollments()
  const [batchId, setBatchId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeBatches = batches.filter((b) => b.active)
  const roster = useMemo(
    () => enrollments.filter((e) => e.batch_id === batchId && e.active),
    [enrollments, batchId]
  )

  useEffect(() => {
    if (!batchId && activeBatches.length > 0) setBatchId(activeBatches[0].id)
  }, [activeBatches, batchId])

  // Stable key so the roster effect only reloads when membership actually changes.
  const rosterKey = roster.map((e) => e.id).join(',')

  useEffect(() => {
    let cancelled = false
    async function loadExisting() {
      if (!batchId || roster.length === 0) {
        setStatuses({})
        return
      }
      const enrollmentIds = roster.map((e) => e.id)
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('class_date', date)
        .in('enrollment_id', enrollmentIds)
      if (cancelled) return
      if (error) {
        setError(error.message)
        return
      }
      const next: Record<string, AttendanceStatus> = {}
      for (const e of roster) next[e.id] = 'present'
      for (const row of data ?? []) next[row.enrollment_id] = row.status
      setStatuses(next)
    }
    loadExisting()
    setSaved(false)
    setError(null)
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId, date, rosterKey])

  async function handleSave() {
    setSaving(true)
    setError(null)
    const rows = roster.map((e) => ({
      enrollment_id: e.id,
      class_date: date,
      status: statuses[e.id] ?? 'present',
    }))
    const { error: upsertError } = await supabase
      .from('attendance')
      .upsert(rows, { onConflict: 'enrollment_id,class_date' })
    setSaving(false)
    if (upsertError) {
      setError(`Could not save attendance: ${upsertError.message}`)
      return
    }
    setSaved(true)
  }

  if (batchesLoading) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Attendance</h1>

      <div className="flex flex-wrap gap-3">
        <Select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="max-w-xs">
          <option value="">Select batch…</option>
          {activeBatches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="max-w-[10rem]" />
      </div>

      {batchId && (
        <Card className="p-4">
          {roster.length === 0 ? (
            <p className="text-sm text-slate-500">No active students enrolled in this batch.</p>
          ) : (
            <>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {roster.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-sm text-slate-900 dark:text-slate-100">{e.students.name}</span>
                    <Select
                      value={statuses[e.id] ?? 'present'}
                      onChange={(ev) => setStatuses({ ...statuses, [e.id]: ev.target.value as AttendanceStatus })}
                      className="w-auto"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s[0].toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </Select>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center gap-3">
                <Button onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving…' : 'Save attendance'}
                </Button>
                {saved && <span className="text-sm text-green-600">Saved.</span>}
                {error && <span className="text-sm text-red-600">{error}</span>}
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  )
}

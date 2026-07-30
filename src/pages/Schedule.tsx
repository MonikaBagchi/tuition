import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useBatches } from '../hooks/useBatches'
import { useEnrollments } from '../hooks/useEnrollments'
import { Card } from '../components/ui'
import { DAY_SHORT, formatTime } from '../lib/dates'

export function Schedule() {
  const { batches, loading } = useBatches()
  const { enrollments } = useEnrollments()

  const slotsByDay = useMemo(() => {
    const days: { day: number; batch: (typeof batches)[number]; start: string; end: string; slotId: string }[][] =
      Array.from({ length: 7 }, () => [])
    for (const batch of batches) {
      if (!batch.active) continue
      for (const slot of batch.batch_schedule_slots) {
        days[slot.day_of_week].push({ day: slot.day_of_week, batch, start: slot.start_time, end: slot.end_time, slotId: slot.id })
      }
    }
    days.forEach((d) => d.sort((a, b) => a.start.localeCompare(b.start)))
    return days
  }, [batches])

  const today = new Date().getDay()

  if (loading) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Weekly schedule</h1>
      <div className="grid grid-cols-1 gap-3 overflow-x-auto sm:grid-cols-2 lg:grid-cols-7">
        {DAY_SHORT.map((label, dayIndex) => (
          <Card key={label} className={`p-3 ${dayIndex === today ? 'ring-2 ring-teal-500' : ''}`}>
            <p className="mb-2 text-xs font-semibold uppercase text-slate-500">{label}</p>
            {slotsByDay[dayIndex].length === 0 ? (
              <p className="text-xs text-slate-400">Free</p>
            ) : (
              <ul className="space-y-2">
                {slotsByDay[dayIndex].map((item) => {
                  const rosterCount = enrollments.filter((e) => e.batch_id === item.batch.id && e.active).length
                  return (
                    <li key={item.slotId} className="rounded-md bg-slate-50 p-2 text-xs dark:bg-slate-800">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{item.batch.name}</p>
                      <p className="text-slate-500">
                        {formatTime(item.start)}–{formatTime(item.end)}
                      </p>
                      <p className="text-slate-500">
                        {item.batch.subject} · {rosterCount} student{rosterCount === 1 ? '' : 's'}
                      </p>
                      {item.batch.meeting_link && (
                        <a
                          href={item.batch.meeting_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-teal-700 hover:underline dark:text-teal-400"
                        >
                          Join ↗
                        </a>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        ))}
      </div>
      <p className="text-xs text-slate-400">
        Manage batches, time slots, and rosters from the{' '}
        <Link to="/batches" className="text-teal-700 hover:underline dark:text-teal-400">
          Batches
        </Link>{' '}
        page.
      </p>
    </div>
  )
}

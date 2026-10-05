import { useMemo, useState } from 'react'
import { useBatches } from '../hooks/useBatches'
import { useStudents } from '../hooks/useStudents'
import { useEnrollments } from '../hooks/useEnrollments'
import { Badge, Button, Card, Input, Label, Modal, Select } from '../components/ui'
import { DAY_NAMES, buildZoomInvite, formatTime } from '../lib/dates'
import type { BatchRow, MeetingPlatform } from '../lib/database.types'

const emptyBatchForm = {
  name: '',
  subject: '',
  grade: '',
  board: '',
  meeting_platform: 'zoom' as MeetingPlatform,
  meeting_link: '',
  meeting_passcode: '',
}

export function Batches() {
  const { batches, loading, createBatch, updateBatch, addSlot, removeSlot } = useBatches()
  const { students } = useStudents()
  const { enrollments, createEnrollment, updateEnrollment } = useEnrollments()

  const [batchModalOpen, setBatchModalOpen] = useState(false)
  const [editingBatch, setEditingBatch] = useState<BatchRow | null>(null)
  const [batchForm, setBatchForm] = useState(emptyBatchForm)
  const [batchError, setBatchError] = useState<string | null>(null)
  const [copiedBatchId, setCopiedBatchId] = useState<string | null>(null)

  const [slotBatchId, setSlotBatchId] = useState<string | null>(null)
  const [slotForm, setSlotForm] = useState({ day_of_week: '1', start_time: '16:00', end_time: '17:00' })

  const [enrollBatchId, setEnrollBatchId] = useState<string | null>(null)
  const [enrollForm, setEnrollForm] = useState({ student_id: '', fee_amount: '', fee_cycle: 'monthly' })

  const subjects = useMemo(() => Array.from(new Set(batches.map((b) => b.subject))).sort(), [batches])
  const grades = useMemo(() => Array.from(new Set(batches.map((b) => b.grade))).sort(), [batches])
  const boards = useMemo(() => Array.from(new Set(batches.map((b) => b.board))).sort(), [batches])

  function openAddBatch() {
    setEditingBatch(null)
    setBatchForm(emptyBatchForm)
    setBatchError(null)
    setBatchModalOpen(true)
  }

  function openEditBatch(b: BatchRow) {
    setEditingBatch(b)
    setBatchForm({
      name: b.name,
      subject: b.subject,
      grade: b.grade,
      board: b.board,
      meeting_platform: b.meeting_platform,
      meeting_link: b.meeting_link ?? '',
      meeting_passcode: b.meeting_passcode ?? '',
    })
    setBatchError(null)
    setBatchModalOpen(true)
  }

  async function handleSaveBatch() {
    if (!batchForm.name || !batchForm.subject || !batchForm.grade || !batchForm.board) {
      setBatchError('Name, subject, grade, and board are required.')
      return
    }
    const payload = {
      ...batchForm,
      meeting_link: batchForm.meeting_link || null,
      meeting_passcode: batchForm.meeting_passcode || null,
    }
    const result = editingBatch
      ? await updateBatch(editingBatch.id, payload)
      : await createBatch({ ...payload, active: true })
    if (result.error) setBatchError(result.error)
    else setBatchModalOpen(false)
  }

  async function copyInvite(b: (typeof batches)[number]) {
    await navigator.clipboard.writeText(buildZoomInvite(b, b.batch_schedule_slots))
    setCopiedBatchId(b.id)
    setTimeout(() => setCopiedBatchId((id) => (id === b.id ? null : id)), 2000)
  }

  async function handleAddSlot() {
    if (!slotBatchId) return
    await addSlot({
      batch_id: slotBatchId,
      day_of_week: Number(slotForm.day_of_week),
      start_time: slotForm.start_time,
      end_time: slotForm.end_time,
      timezone: 'Asia/Kolkata',
    })
    setSlotBatchId(null)
  }

  async function handleEnroll() {
    if (!enrollBatchId || !enrollForm.student_id) return
    await createEnrollment({
      student_id: enrollForm.student_id,
      batch_id: enrollBatchId,
      fee_amount: Number(enrollForm.fee_amount) || 0,
      fee_cycle: enrollForm.fee_cycle as 'monthly' | 'per_session' | 'quarterly' | 'other',
      start_date: new Date().toISOString().slice(0, 10),
      end_date: null,
      active: true,
    })
    setEnrollBatchId(null)
    setEnrollForm({ student_id: '', fee_amount: '', fee_cycle: 'monthly' })
  }

  if (loading) return <p className="text-slate-500">Loading…</p>

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Batches</h1>
        <Button onClick={openAddBatch}>+ Add batch</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {batches.map((b) => {
          const roster = enrollments.filter((e) => e.batch_id === b.id)
          const enrolledStudentIds = new Set(roster.map((e) => e.student_id))
          const availableStudents = students.filter((s) => !enrolledStudentIds.has(s.id) && s.active)

          return (
            <Card key={b.id} className="p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{b.name}</p>
                  <p className="text-xs text-slate-500">
                    {b.subject} · {b.grade} · {b.board}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={b.active ? 'green' : 'slate'}>{b.active ? 'Active' : 'Inactive'}</Badge>
                  <Button variant="ghost" onClick={() => openEditBatch(b)}>
                    Edit
                  </Button>
                </div>
              </div>

              {b.meeting_link && (
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <a href={b.meeting_link} target="_blank" rel="noreferrer" className="text-teal-700 hover:underline dark:text-teal-400">
                    {b.meeting_platform === 'zoom' ? 'Zoom link' : b.meeting_platform === 'google_meet' ? 'Google Meet link' : 'Meeting link'} ↗
                  </a>
                  {b.meeting_passcode && <span className="text-slate-500">Passcode: {b.meeting_passcode}</span>}
                  <button onClick={() => copyInvite(b)} className="text-slate-500 hover:underline">
                    {copiedBatchId === b.id ? 'Copied!' : 'Copy invite'}
                  </button>
                </div>
              )}

              <div className="mt-3">
                <p className="mb-1 text-xs font-semibold uppercase text-slate-500">Schedule</p>
                <ul className="mb-1 space-y-1">
                  {b.batch_schedule_slots
                    .slice()
                    .sort((a, c) => a.day_of_week - c.day_of_week)
                    .map((s) => (
                      <li key={s.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                        <span>
                          {DAY_NAMES[s.day_of_week]} · {formatTime(s.start_time)}–{formatTime(s.end_time)}
                        </span>
                        <button onClick={() => removeSlot(s.id)} className="text-red-500 hover:underline">
                          remove
                        </button>
                      </li>
                    ))}
                </ul>
                {slotBatchId === b.id ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <Select
                      value={slotForm.day_of_week}
                      onChange={(e) => setSlotForm({ ...slotForm, day_of_week: e.target.value })}
                      className="w-auto"
                    >
                      {DAY_NAMES.map((d, i) => (
                        <option key={d} value={i}>
                          {d}
                        </option>
                      ))}
                    </Select>
                    <Input
                      type="time"
                      value={slotForm.start_time}
                      onChange={(e) => setSlotForm({ ...slotForm, start_time: e.target.value })}
                      className="w-auto"
                    />
                    <Input
                      type="time"
                      value={slotForm.end_time}
                      onChange={(e) => setSlotForm({ ...slotForm, end_time: e.target.value })}
                      className="w-auto"
                    />
                    <Button onClick={handleAddSlot}>Add</Button>
                    <Button variant="secondary" onClick={() => setSlotBatchId(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button variant="ghost" onClick={() => setSlotBatchId(b.id)}>
                    + Add time slot
                  </Button>
                )}
              </div>

              <div className="mt-3">
                <p className="mb-1 text-xs font-semibold uppercase text-slate-500">Roster ({roster.length})</p>
                <ul className="mb-1 space-y-1">
                  {roster.map((e) => (
                    <li key={e.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span>{e.students.name}</span>
                      <span className="flex items-center gap-2">
                        ₹{e.fee_amount}/{e.fee_cycle}
                        <button
                          onClick={() => updateEnrollment(e.id, { active: !e.active })}
                          className="text-slate-400 hover:underline"
                        >
                          {e.active ? 'end' : 'reactivate'}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                {enrollBatchId === b.id ? (
                  <div className="flex flex-wrap items-end gap-2">
                    <Select
                      value={enrollForm.student_id}
                      onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}
                      className="w-auto"
                    >
                      <option value="">Select student…</option>
                      {availableStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </Select>
                    <Input
                      type="number"
                      placeholder="Fee"
                      value={enrollForm.fee_amount}
                      onChange={(e) => setEnrollForm({ ...enrollForm, fee_amount: e.target.value })}
                      className="w-24"
                    />
                    <Select
                      value={enrollForm.fee_cycle}
                      onChange={(e) => setEnrollForm({ ...enrollForm, fee_cycle: e.target.value })}
                      className="w-auto"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="per_session">Per session</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="other">Other</option>
                    </Select>
                    <Button onClick={handleEnroll}>Enroll</Button>
                    <Button variant="secondary" onClick={() => setEnrollBatchId(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button variant="ghost" onClick={() => setEnrollBatchId(b.id)}>
                    + Enroll student
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={batchModalOpen} onClose={() => setBatchModalOpen(false)} title={editingBatch ? 'Edit batch' : 'Add batch'}>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input
              value={batchForm.name}
              onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
              placeholder="e.g. Class 10 ICSE Biology"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Subject</Label>
              <Input
                list="subject-options"
                value={batchForm.subject}
                onChange={(e) => setBatchForm({ ...batchForm, subject: e.target.value })}
                placeholder="Physics"
              />
              <datalist id="subject-options">
                {subjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div>
              <Label>Grade</Label>
              <Input
                list="grade-options"
                value={batchForm.grade}
                onChange={(e) => setBatchForm({ ...batchForm, grade: e.target.value })}
                placeholder="10"
              />
              <datalist id="grade-options">
                {grades.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <Label>Board</Label>
              <Input
                list="board-options"
                value={batchForm.board}
                onChange={(e) => setBatchForm({ ...batchForm, board: e.target.value })}
                placeholder="CBSE"
              />
              <datalist id="board-options">
                {boards.map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Meeting platform</Label>
              <Select
                value={batchForm.meeting_platform}
                onChange={(e) => setBatchForm({ ...batchForm, meeting_platform: e.target.value as MeetingPlatform })}
              >
                <option value="zoom">Zoom</option>
                <option value="google_meet">Google Meet</option>
                <option value="other">Other</option>
              </Select>
            </div>
            <div>
              <Label>Meeting link</Label>
              <Input
                value={batchForm.meeting_link}
                onChange={(e) => setBatchForm({ ...batchForm, meeting_link: e.target.value })}
                placeholder="https://zoom.us/j/…"
              />
            </div>
          </div>
          <div>
            <Label>Passcode (optional)</Label>
            <Input
              value={batchForm.meeting_passcode}
              onChange={(e) => setBatchForm({ ...batchForm, meeting_passcode: e.target.value })}
            />
          </div>
          {batchError && <p className="text-sm text-red-600">{batchError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBatchModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveBatch}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

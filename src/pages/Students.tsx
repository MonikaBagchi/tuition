import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStudents } from '../hooks/useStudents'
import { useEnrollments } from '../hooks/useEnrollments'
import { Badge, Button, Card, Input, Label, Modal, Select } from '../components/ui'
import type { StudentRow } from '../lib/database.types'

const emptyForm = {
  name: '',
  grade: '',
  board: '',
  parent_name: '',
  contact_phone: '',
  whatsapp_number: '',
  email: '',
  joined_date: new Date().toISOString().slice(0, 10),
  active: true,
  notes: '',
}

export function Students() {
  const { students, loading, createStudent, updateStudent } = useStudents()
  const { enrollments } = useEnrollments()
  const [search, setSearch] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [boardFilter, setBoardFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<StudentRow | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const grades = useMemo(() => Array.from(new Set(students.map((s) => s.grade))).sort(), [students])
  const boards = useMemo(() => Array.from(new Set(students.map((s) => s.board))).sort(), [students])

  const subjectsByStudent = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const e of enrollments) {
      if (!e.active) continue
      const list = map.get(e.student_id) ?? []
      if (!list.includes(e.batches.subject)) list.push(e.batches.subject)
      map.set(e.student_id, list)
    }
    return map
  }, [enrollments])

  const filtered = students.filter((s) => {
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false
    if (gradeFilter && s.grade !== gradeFilter) return false
    if (boardFilter && s.board !== boardFilter) return false
    return true
  })

  function openAdd() {
    setEditing(null)
    setForm(emptyForm)
    setError(null)
    setModalOpen(true)
  }

  function openEdit(s: StudentRow) {
    setEditing(s)
    setForm({
      name: s.name,
      grade: s.grade,
      board: s.board,
      parent_name: s.parent_name ?? '',
      contact_phone: s.contact_phone ?? '',
      whatsapp_number: s.whatsapp_number ?? '',
      email: s.email ?? '',
      joined_date: s.joined_date,
      active: s.active,
      notes: s.notes ?? '',
    })
    setError(null)
    setModalOpen(true)
  }

  async function handleSave() {
    if (!form.name || !form.grade || !form.board) {
      setError('Name, grade, and board are required.')
      return
    }
    setSaving(true)
    const payload = {
      name: form.name,
      grade: form.grade,
      board: form.board,
      parent_name: form.parent_name || null,
      contact_phone: form.contact_phone || null,
      whatsapp_number: form.whatsapp_number || null,
      email: form.email || null,
      joined_date: form.joined_date,
      active: form.active,
      notes: form.notes || null,
    }
    const result = editing ? await updateStudent(editing.id, payload) : await createStudent(payload)
    setSaving(false)
    if (result.error) setError(result.error)
    else setModalOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Students</h1>
        <Button onClick={openAdd}>+ Add student</Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search by name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="max-w-[10rem]">
          <option value="">All grades</option>
          {grades.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
        <Select value={boardFilter} onChange={(e) => setBoardFilter(e.target.value)} className="max-w-[10rem]">
          <option value="">All boards</option>
          {boards.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </Select>
      </div>

      <Card className="overflow-x-auto">
        {loading ? (
          <p className="p-4 text-sm text-slate-500">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">No students found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Grade / Board</th>
                <th className="px-4 py-2 font-medium">Subjects</th>
                <th className="px-4 py-2 font-medium">Contact</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5">
                    <Link to={`/students/${s.id}`} className="font-medium text-teal-700 hover:underline dark:text-teal-400">
                      {s.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {s.grade} · {s.board}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {(subjectsByStudent.get(s.id) ?? []).map((subj) => (
                        <Badge key={subj}>{subj}</Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {s.whatsapp_number || s.contact_phone || '—'}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge tone={s.active ? 'green' : 'slate'}>{s.active ? 'Active' : 'Inactive'}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button variant="ghost" onClick={() => openEdit(s)}>
                      Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit student' : 'Add student'}>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Grade</Label>
              <Input
                list="grade-options"
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                placeholder="e.g. 10"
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
                value={form.board}
                onChange={(e) => setForm({ ...form, board: e.target.value })}
                placeholder="e.g. CBSE"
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
              <Label>Parent name</Label>
              <Input value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} />
            </div>
            <div>
              <Label>Joined date</Label>
              <Input
                type="date"
                value={form.joined_date}
                onChange={(e) => setForm({ ...form, joined_date: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>WhatsApp number</Label>
              <Input
                value={form.whatsapp_number}
                onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
                placeholder="+91…"
              />
            </div>
            <div>
              <Label>Contact phone</Label>
              <Input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <Label>Notes</Label>
            <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm({ ...form, active: e.target.checked })}
            />
            Active
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

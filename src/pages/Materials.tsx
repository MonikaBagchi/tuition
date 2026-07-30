import { useMemo, useState } from 'react'
import { useMaterials } from '../hooks/useMaterials'
import { Badge, Button, Card, Input, Label, Modal, Select } from '../components/ui'
import type { MaterialType } from '../lib/database.types'

const emptyForm = {
  title: '',
  subject: '',
  grade: '',
  board: '',
  topic: '',
  material_type: 'notes' as MaterialType,
  drive_link: '',
  tags: '',
}

const typeLabels: Record<MaterialType, string> = {
  question_paper: 'Question paper',
  ppt: 'PPT',
  notes: 'Notes',
  other: 'Other',
}

export function Materials() {
  const { materials, loading, createMaterial, deleteMaterial } = useMaterials()
  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const subjects = useMemo(() => Array.from(new Set(materials.map((m) => m.subject))).sort(), [materials])
  const grades = useMemo(() => Array.from(new Set(materials.map((m) => m.grade))).sort(), [materials])

  const filtered = materials.filter((m) => {
    if (search && !m.title.toLowerCase().includes(search.toLowerCase()) && !(m.topic ?? '').toLowerCase().includes(search.toLowerCase()))
      return false
    if (subjectFilter && m.subject !== subjectFilter) return false
    if (gradeFilter && m.grade !== gradeFilter) return false
    if (typeFilter && m.material_type !== typeFilter) return false
    return true
  })

  function openAdd() {
    setForm(emptyForm)
    setError(null)
    setModalOpen(true)
  }

  async function handleSave() {
    if (!form.title || !form.subject || !form.grade || !form.drive_link) {
      setError('Title, subject, grade, and the Drive link are required.')
      return
    }
    setSaving(true)
    const result = await createMaterial({
      title: form.title,
      subject: form.subject,
      grade: form.grade,
      board: form.board || null,
      topic: form.topic || null,
      material_type: form.material_type,
      drive_link: form.drive_link,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    })
    setSaving(false)
    if (result.error) setError(result.error)
    else setModalOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Materials</h1>
        <Button onClick={openAdd}>+ Add material</Button>
      </div>

      <div className="flex flex-wrap gap-3">
        <Input placeholder="Search title/topic…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="max-w-[10rem]">
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>
        <Select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="max-w-[10rem]">
          <option value="">All grades</option>
          {grades.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </Select>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="max-w-[10rem]">
          <option value="">All types</option>
          {Object.entries(typeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      <Card className="overflow-x-auto">
        {loading ? (
          <p className="p-4 text-sm text-slate-500">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">No materials found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="px-4 py-2 font-medium">Title</th>
                <th className="px-4 py-2 font-medium">Subject / Grade</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Tags</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5">
                    <a href={m.drive_link} target="_blank" rel="noreferrer" className="font-medium text-teal-700 hover:underline dark:text-teal-400">
                      {m.title}
                    </a>
                    {m.topic && <p className="text-xs text-slate-500">{m.topic}</p>}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {m.subject} · {m.grade}
                    {m.board && ` · ${m.board}`}
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge>{typeLabels[m.material_type]}</Badge>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {m.tags.map((t) => (
                        <Badge key={t} tone="slate">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button variant="ghost" onClick={() => deleteMaterial(m.id)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add material">
        <div className="space-y-3">
          <div>
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Subject</Label>
              <Input list="mat-subject-options" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              <datalist id="mat-subject-options">
                {subjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div>
              <Label>Grade</Label>
              <Input list="mat-grade-options" value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} />
              <datalist id="mat-grade-options">
                {grades.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <Label>Board</Label>
              <Input value={form.board} onChange={(e) => setForm({ ...form, board: e.target.value })} placeholder="optional" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Topic</Label>
              <Input value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} placeholder="optional" />
            </div>
            <div>
              <Label>Type</Label>
              <Select value={form.material_type} onChange={(e) => setForm({ ...form, material_type: e.target.value as MaterialType })}>
                <option value="question_paper">Question paper</option>
                <option value="ppt">PPT</option>
                <option value="notes">Notes</option>
                <option value="other">Other</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Google Drive link</Label>
            <Input value={form.drive_link} onChange={(e) => setForm({ ...form, drive_link: e.target.value })} placeholder="https://drive.google.com/…" />
          </div>
          <div>
            <Label>Tags (comma separated)</Label>
            <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="e.g. mid-term, chapter-4" />
          </div>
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

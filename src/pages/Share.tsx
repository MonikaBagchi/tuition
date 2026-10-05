import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useMaterials } from '../hooks/useMaterials'
import { useBatches } from '../hooks/useBatches'
import { useStudents } from '../hooks/useStudents'
import { Badge, Button, Card, Label, Select, TextArea } from '../components/ui'

export function Share() {
  const { materials } = useMaterials()
  const { batches } = useBatches()
  const { students } = useStudents()

  const [recipientType, setRecipientType] = useState<'batch' | 'custom'>('batch')
  const [batchId, setBatchId] = useState('')
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const [history, setHistory] = useState<{ id: string; shared_at: string; message_text: string }[]>([])

  useEffect(() => {
    supabase
      .from('material_shares')
      .select('id, shared_at, message_text')
      .order('shared_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setHistory(data ?? []))
  }, [saved])

  function toggleMaterial(id: string) {
    setSelectedMaterialIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]))
  }

  function toggleStudent(id: string) {
    setSelectedStudentIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]))
  }

  const selectedBatch = batches.find((b) => b.id === batchId)

  function generateMessage() {
    const selectedMaterials = materials.filter((m) => selectedMaterialIds.includes(m.id))
    const lines: string[] = []
    if (note.trim()) lines.push(note.trim(), '')
    if (selectedMaterials.length > 0) {
      lines.push('Sharing today\'s material:')
      for (const m of selectedMaterials) lines.push(`• ${m.title} — ${m.drive_link}`)
    }
    if (recipientType === 'batch' && selectedBatch?.meeting_link) {
      lines.push('', `Next class Zoom: ${selectedBatch.meeting_link}`)
      if (selectedBatch.meeting_passcode) lines.push(`Passcode: ${selectedBatch.meeting_passcode}`)
    }
    setMessage(lines.join('\n'))
    setSaved(false)
  }

  const canGenerate =
    selectedMaterialIds.length > 0 && ((recipientType === 'batch' && batchId) || (recipientType === 'custom' && selectedStudentIds.length > 0))

  async function handleCopy() {
    await navigator.clipboard.writeText(message)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleLogShare() {
    const { data, error } = await supabase
      .from('material_shares')
      .insert({
        batch_id: recipientType === 'batch' ? batchId : null,
        student_ids: recipientType === 'custom' ? selectedStudentIds : [],
        note: note || null,
        message_text: message,
      })
      .select()
      .single()
    if (error || !data) return
    if (selectedMaterialIds.length > 0) {
      await supabase
        .from('material_share_items')
        .insert(selectedMaterialIds.map((material_id) => ({ share_id: data.id, material_id })))
    }
    setSaved(true)
  }

  const singleWhatsappNumber =
    recipientType === 'custom' && selectedStudentIds.length === 1
      ? students.find((s) => s.id === selectedStudentIds[0])?.whatsapp_number
      : null

  const materialsBySubject = useMemo(() => {
    const map = new Map<string, typeof materials>()
    for (const m of materials) {
      const list = map.get(m.subject) ?? []
      list.push(m)
      map.set(m.subject, list)
    }
    return map
  }, [materials])

  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Share materials</h1>

      <Card className="p-4 space-y-4">
        <div>
          <Label>Recipients</Label>
          <div className="flex gap-2">
            <Button variant={recipientType === 'batch' ? 'primary' : 'secondary'} onClick={() => setRecipientType('batch')}>
              A batch
            </Button>
            <Button variant={recipientType === 'custom' ? 'primary' : 'secondary'} onClick={() => setRecipientType('custom')}>
              Custom students
            </Button>
          </div>
        </div>

        {recipientType === 'batch' ? (
          <Select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="max-w-xs">
            <option value="">Select batch…</option>
            {batches
              .filter((b) => b.active)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
          </Select>
        ) : (
          <div className="flex flex-wrap gap-2">
            {students
              .filter((s) => s.active)
              .map((s) => (
                <label
                  key={s.id}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${
                    selectedStudentIds.includes(s.id)
                      ? 'border-teal-600 bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300'
                      : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <input type="checkbox" className="hidden" checked={selectedStudentIds.includes(s.id)} onChange={() => toggleStudent(s.id)} />
                  {s.name}
                </label>
              ))}
          </div>
        )}

        <div>
          <Label>Materials to include</Label>
          <div className="max-h-64 space-y-3 overflow-y-auto rounded-md border border-slate-200 p-3 dark:border-slate-800">
            {[...materialsBySubject.entries()].map(([subject, items]) => (
              <div key={subject}>
                <p className="mb-1 text-xs font-semibold uppercase text-slate-500">{subject}</p>
                <div className="space-y-1">
                  {items.map((m) => (
                    <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input type="checkbox" checked={selectedMaterialIds.includes(m.id)} onChange={() => toggleMaterial(m.id)} />
                      {m.title} <Badge tone="slate">{m.grade}</Badge>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            {materials.length === 0 && <p className="text-sm text-slate-500">No materials yet — add some from the Materials page.</p>}
          </div>
        </div>

        <div>
          <Label>Note (optional)</Label>
          <TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please go through this before Friday's class." />
        </div>

        <Button onClick={generateMessage} disabled={!canGenerate}>
          Generate message
        </Button>

        {message && (
          <div className="space-y-2">
            <Label>Message preview (editable)</Label>
            <TextArea rows={6} value={message} onChange={(e) => setMessage(e.target.value)} />
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={handleCopy}>{copied ? 'Copied!' : 'Copy message'}</Button>
              {singleWhatsappNumber && (
                <a
                  href={`https://wa.me/${singleWhatsappNumber.replace(/[^\d]/g, '')}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700"
                >
                  Open in WhatsApp
                </a>
              )}
              <Button variant="secondary" onClick={handleLogShare}>
                {saved ? 'Logged ✓' : 'Log this share'}
              </Button>
            </div>
            {recipientType === 'batch' && selectedBatch && (
              <p className="text-xs text-slate-500">
                Paste this into your WhatsApp broadcast list for <strong>{selectedBatch.name}</strong>.
              </p>
            )}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">Recent shares</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No shares logged yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((h) => (
              <li key={h.id} className="py-2 text-xs text-slate-500">
                {new Date(h.shared_at).toLocaleString()} — {h.message_text.slice(0, 80)}
                {h.message_text.length > 80 ? '…' : ''}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

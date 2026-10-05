export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function currentPeriodLabel(date = new Date()) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

export function buildZoomInvite(
  batch: { name: string; meeting_link: string | null; meeting_passcode: string | null },
  slots: { day_of_week: number; start_time: string; end_time: string }[]
) {
  const lines = [`*${batch.name}* — Zoom class`]
  for (const s of [...slots].sort((a, b) => a.day_of_week - b.day_of_week)) {
    lines.push(`${DAY_NAMES[s.day_of_week]} ${formatTime(s.start_time)}–${formatTime(s.end_time)}`)
  }
  if (batch.meeting_link) lines.push(`Join: ${batch.meeting_link}`)
  if (batch.meeting_passcode) lines.push(`Passcode: ${batch.meeting_passcode}`)
  return lines.join('\n')
}

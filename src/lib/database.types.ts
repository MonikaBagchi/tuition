// Hand-written types mirroring supabase/schema.sql.
// If you have the Supabase CLI installed later, you can regenerate this file with:
//   supabase gen types typescript --project-id <your-project-ref> > src/lib/database.types.ts

export type MeetingPlatform = 'zoom' | 'google_meet' | 'other'
export type FeeCycle = 'monthly' | 'per_session' | 'quarterly' | 'other'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'cancelled'
export type PaymentMode = 'cash' | 'upi' | 'bank_transfer' | 'other'
export type MaterialType = 'question_paper' | 'ppt' | 'notes' | 'other'

export interface StudentRow {
  id: string
  tutor_id: string
  name: string
  grade: string
  board: string
  parent_name: string | null
  contact_phone: string | null
  whatsapp_number: string | null
  email: string | null
  joined_date: string
  active: boolean
  notes: string | null
  created_at: string
}

export interface BatchRow {
  id: string
  tutor_id: string
  name: string
  subject: string
  grade: string
  board: string
  meeting_platform: MeetingPlatform
  meeting_link: string | null
  meeting_passcode: string | null
  active: boolean
  created_at: string
}

export interface BatchScheduleSlotRow {
  id: string
  tutor_id: string
  batch_id: string
  day_of_week: number
  start_time: string
  end_time: string
  timezone: string
  created_at: string
}

export interface EnrollmentRow {
  id: string
  tutor_id: string
  student_id: string
  batch_id: string
  fee_amount: number
  fee_cycle: FeeCycle
  start_date: string
  end_date: string | null
  active: boolean
  created_at: string
}

export interface AttendanceRow {
  id: string
  tutor_id: string
  enrollment_id: string
  class_date: string
  status: AttendanceStatus
  marked_at: string
}

export interface PaymentRow {
  id: string
  tutor_id: string
  enrollment_id: string
  amount: number
  payment_date: string
  mode: PaymentMode
  period_covered: string
  notes: string | null
  created_at: string
}

export interface MaterialRow {
  id: string
  tutor_id: string
  title: string
  subject: string
  grade: string
  board: string | null
  topic: string | null
  material_type: MaterialType
  drive_link: string
  tags: string[]
  created_at: string
}

export interface MaterialShareRow {
  id: string
  tutor_id: string
  batch_id: string | null
  student_ids: string[]
  note: string | null
  message_text: string
  shared_at: string
}

export interface MaterialShareItemRow {
  id: string
  share_id: string
  material_id: string
}

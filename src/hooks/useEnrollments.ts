import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { EnrollmentRow, StudentRow, BatchRow } from '../lib/database.types'

export interface EnrollmentWithRelations extends EnrollmentRow {
  students: StudentRow
  batches: BatchRow
}

export function useEnrollments() {
  const [enrollments, setEnrollments] = useState<EnrollmentWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('enrollments')
      .select('*, students(*), batches(*)')
      .order('created_at')
    if (error) setError(error.message)
    else setEnrollments((data as EnrollmentWithRelations[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function createEnrollment(input: Omit<EnrollmentRow, 'id' | 'tutor_id' | 'created_at'>) {
    const { error } = await supabase.from('enrollments').insert(input)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  async function updateEnrollment(id: string, input: Partial<Omit<EnrollmentRow, 'id' | 'tutor_id'>>) {
    const { error } = await supabase.from('enrollments').update(input).eq('id', id)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  return { enrollments, loading, error, refresh, createEnrollment, updateEnrollment }
}

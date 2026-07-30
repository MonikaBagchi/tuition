import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { StudentRow } from '../lib/database.types'

export function useStudents() {
  const [students, setStudents] = useState<StudentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('students').select('*').order('name')
    if (error) setError(error.message)
    else setStudents(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function createStudent(input: Omit<StudentRow, 'id' | 'tutor_id' | 'created_at'>) {
    const { error } = await supabase.from('students').insert(input)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  async function updateStudent(id: string, input: Partial<Omit<StudentRow, 'id' | 'tutor_id'>>) {
    const { error } = await supabase.from('students').update(input).eq('id', id)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  return { students, loading, error, refresh, createStudent, updateStudent }
}

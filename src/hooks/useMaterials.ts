import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { MaterialRow } from '../lib/database.types'

export function useMaterials() {
  const [materials, setMaterials] = useState<MaterialRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from('materials').select('*').order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setMaterials(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function createMaterial(input: Omit<MaterialRow, 'id' | 'tutor_id' | 'created_at'>) {
    const { error } = await supabase.from('materials').insert(input)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  async function updateMaterial(id: string, input: Partial<Omit<MaterialRow, 'id' | 'tutor_id'>>) {
    const { error } = await supabase.from('materials').update(input).eq('id', id)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  async function deleteMaterial(id: string) {
    const { error } = await supabase.from('materials').delete().eq('id', id)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  return { materials, loading, error, refresh, createMaterial, updateMaterial, deleteMaterial }
}

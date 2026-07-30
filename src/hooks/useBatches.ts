import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { BatchRow, BatchScheduleSlotRow } from '../lib/database.types'

export interface BatchWithSlots extends BatchRow {
  batch_schedule_slots: BatchScheduleSlotRow[]
}

export function useBatches() {
  const [batches, setBatches] = useState<BatchWithSlots[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('batches')
      .select('*, batch_schedule_slots(*)')
      .order('name')
    if (error) setError(error.message)
    else setBatches((data as BatchWithSlots[]) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  async function createBatch(input: Omit<BatchRow, 'id' | 'tutor_id' | 'created_at'>) {
    const { data, error } = await supabase.from('batches').insert(input).select().single()
    if (error) return { error: error.message, batch: null }
    await refresh()
    return { error: null, batch: data as BatchRow }
  }

  async function updateBatch(id: string, input: Partial<Omit<BatchRow, 'id' | 'tutor_id'>>) {
    const { error } = await supabase.from('batches').update(input).eq('id', id)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  async function addSlot(input: Omit<BatchScheduleSlotRow, 'id' | 'tutor_id' | 'created_at'>) {
    const { error } = await supabase.from('batch_schedule_slots').insert(input)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  async function removeSlot(id: string) {
    const { error } = await supabase.from('batch_schedule_slots').delete().eq('id', id)
    if (error) return { error: error.message }
    await refresh()
    return { error: null }
  }

  return { batches, loading, error, refresh, createBatch, updateBatch, addSlot, removeSlot }
}

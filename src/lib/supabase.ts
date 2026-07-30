import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in your Supabase project values.'
  )
}

// Not using supabase-js's generic Database typing here — hand-maintaining it to match
// every postgrest-js version's expected shape is unnecessary complexity for this project.
// Query results are cast to the Row/Insert interfaces in database.types.ts at the call site.
// If you install the Supabase CLI later, `supabase gen types typescript` produces a real
// Database type you can wire back in.
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

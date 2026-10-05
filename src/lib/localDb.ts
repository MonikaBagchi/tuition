// Local-only stand-in for the Supabase client, enabled with VITE_LOCAL_MODE=true.
// Data lives in localStorage so the app can be tried without a Supabase project or login.
// It implements just the query-builder surface this app uses.

type Row = Record<string, unknown>
type Result = { data: unknown; error: { message: string } | null }

const STORAGE_KEY = 'tuition-local-db'

const RELATIONS: Record<string, Record<string, { table: string; fk: string; many: boolean; parentKey?: string }>> = {
  enrollments: {
    students: { table: 'students', fk: 'student_id', many: false },
    batches: { table: 'batches', fk: 'batch_id', many: false },
  },
  batches: {
    batch_schedule_slots: { table: 'batch_schedule_slots', fk: 'batch_id', many: true, parentKey: 'id' },
  },
}

function load(): Record<string, Row[]> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function save(db: Record<string, Row[]>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

const DEFAULTS: Record<string, () => Row> = {
  students: () => ({ joined_date: today(), active: true }),
  batches: () => ({ meeting_platform: 'zoom', active: true }),
  batch_schedule_slots: () => ({ timezone: 'Asia/Kolkata' }),
  enrollments: () => ({ fee_amount: 0, fee_cycle: 'monthly', start_date: today(), active: true }),
  attendance: () => ({ status: 'present', marked_at: new Date().toISOString() }),
  payments: () => ({ payment_date: today(), mode: 'upi' }),
  materials: () => ({ material_type: 'notes', tags: [] }),
  material_shares: () => ({ student_ids: [], shared_at: new Date().toISOString() }),
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

class Query implements PromiseLike<Result> {
  private op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select'
  private payload: Row | Row[] = []
  private conflict: string[] = []
  private filters: ((r: Row) => boolean)[] = []
  private orderBy: { col: string; asc: boolean } | null = null
  private max: number | null = null
  private columns = '*'
  private wantSingle = false
  private returning = false

  private table: string

  constructor(table: string) {
    this.table = table
  }

  select(columns = '*') {
    if (this.op === 'select') this.columns = columns
    else this.returning = true
    return this
  }
  insert(p: Row | Row[]) {
    this.op = 'insert'
    this.payload = p
    return this
  }
  update(p: Row) {
    this.op = 'update'
    this.payload = p
    return this
  }
  delete() {
    this.op = 'delete'
    return this
  }
  upsert(p: Row | Row[], opts?: { onConflict?: string }) {
    this.op = 'upsert'
    this.payload = p
    this.conflict = opts?.onConflict?.split(',') ?? []
    return this
  }
  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val)
    return this
  }
  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]))
    return this
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orderBy = { col, asc: opts?.ascending ?? true }
    return this
  }
  limit(n: number) {
    this.max = n
    return this
  }
  single() {
    this.wantSingle = true
    return this
  }

  then<T1 = Result, T2 = never>(
    onfulfilled?: ((v: Result) => T1 | PromiseLike<T1>) | null,
    onrejected?: ((e: unknown) => T2 | PromiseLike<T2>) | null
  ) {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected)
  }

  private run(): Result {
    const db = load()
    const rows = (db[this.table] ??= [])
    const matches = (r: Row) => this.filters.every((f) => f(r))
    let out: Row[] = []

    if (this.op === 'insert' || this.op === 'upsert') {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload]
      for (const item of items) {
        const existing =
          this.op === 'upsert' && this.conflict.length
            ? rows.find((r) => this.conflict.every((c) => r[c] === item[c]))
            : undefined
        if (existing) {
          Object.assign(existing, item)
          out.push(existing)
        } else {
          const row = {
            id: crypto.randomUUID(),
            tutor_id: 'local',
            created_at: new Date().toISOString(),
            ...(DEFAULTS[this.table]?.() ?? {}),
            ...item,
          }
          rows.push(row)
          out.push(row)
        }
      }
    } else if (this.op === 'update') {
      for (const r of rows.filter(matches)) Object.assign(r, this.payload)
      out = rows.filter(matches)
    } else if (this.op === 'delete') {
      db[this.table] = rows.filter((r) => !matches(r))
      save(db)
      return { data: null, error: null }
    } else {
      out = rows.filter(matches)
    }
    save(db)

    if (this.op !== 'select' && !this.returning) return { data: null, error: null }

    if (this.orderBy) {
      const { col, asc } = this.orderBy
      out = [...out].sort((a, b) => {
        const x = String(a[col] ?? '')
        const y = String(b[col] ?? '')
        return asc ? x.localeCompare(y) : y.localeCompare(x)
      })
    }
    if (this.max !== null) out = out.slice(0, this.max)
    out = out.map((r) => this.project(r, db))

    if (this.wantSingle) {
      return out[0]
        ? { data: out[0], error: null }
        : { data: null, error: { message: 'No rows found' } }
    }
    return { data: out, error: null }
  }

  private project(row: Row, db: Record<string, Row[]>): Row {
    let result: Row = { ...row }
    if (this.columns !== '*' && !this.columns.includes('(')) {
      result = {}
      for (const c of this.columns.split(',').map((s) => s.trim())) result[c] = row[c]
    }
    for (const rel of this.columns.matchAll(/(\w+)\(\*\)/g)) {
      const def = RELATIONS[this.table]?.[rel[1]]
      if (!def) continue
      const target = db[def.table] ?? []
      result[rel[1]] = def.many
        ? target.filter((t) => t[def.fk] === row[def.parentKey ?? 'id'])
        : (target.find((t) => t.id === row[def.fk]) ?? null)
    }
    return result
  }
}

export const localSupabase = {
  from: (table: string) => new Query(table),
  auth: {
    getSession: async () => ({ data: { session: { user: { id: 'local', email: 'local@test' } } } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: async () => ({ error: null }),
    signOut: async () => ({ error: null }),
  },
}

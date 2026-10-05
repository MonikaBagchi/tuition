-- Tuition Organizer schema.
-- Paste this whole file into your Supabase project's SQL Editor and run it once.
-- Everything is scoped to the logged-in tutor (auth.uid()) via row-level security,
-- so it's safe to have exactly one tutor account use this today and more added later.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- students
-- ---------------------------------------------------------------------------
create table students (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  name text not null,
  grade text not null,
  board text not null,
  parent_name text,
  contact_phone text,
  whatsapp_number text,
  email text,
  joined_date date not null default current_date,
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- batches: a recurring class group for one subject/grade/board combination
-- ---------------------------------------------------------------------------
create table batches (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  name text not null,
  subject text not null,
  grade text not null,
  board text not null,
  meeting_platform text not null default 'zoom'
    check (meeting_platform in ('zoom', 'google_meet', 'other')),
  meeting_link text,
  meeting_passcode text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- batch_schedule_slots: one or more weekly time slots per batch.
-- day_of_week follows JS Date.getDay(): 0 = Sunday ... 6 = Saturday.
-- ---------------------------------------------------------------------------
create table batch_schedule_slots (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  batch_id uuid not null references batches (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- enrollments: a student's membership in a batch, carrying their fee for it
-- ---------------------------------------------------------------------------
create table enrollments (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  student_id uuid not null references students (id) on delete cascade,
  batch_id uuid not null references batches (id) on delete cascade,
  fee_amount numeric(10, 2) not null default 0,
  fee_cycle text not null default 'monthly'
    check (fee_cycle in ('monthly', 'per_session', 'quarterly', 'other')),
  start_date date not null default current_date,
  end_date date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (student_id, batch_id)
);

-- ---------------------------------------------------------------------------
-- attendance: one row per enrollment per class date
-- ---------------------------------------------------------------------------
create table attendance (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  enrollment_id uuid not null references enrollments (id) on delete cascade,
  class_date date not null,
  status text not null default 'present'
    check (status in ('present', 'absent', 'late', 'cancelled')),
  marked_at timestamptz not null default now(),
  unique (enrollment_id, class_date)
);

-- ---------------------------------------------------------------------------
-- payments: log of fees actually received against an enrollment
-- ---------------------------------------------------------------------------
create table payments (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  enrollment_id uuid not null references enrollments (id) on delete cascade,
  amount numeric(10, 2) not null,
  payment_date date not null default current_date,
  mode text not null default 'upi'
    check (mode in ('cash', 'upi', 'bank_transfer', 'other')),
  period_covered text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- materials: repository entries pointing at files stored in Google Drive
-- ---------------------------------------------------------------------------
create table materials (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  title text not null,
  subject text not null,
  grade text not null,
  board text,
  topic text,
  material_type text not null default 'notes'
    check (material_type in ('question_paper', 'ppt', 'notes', 'other')),
  drive_link text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- material_shares / material_share_items: log of WhatsApp share prep actions
-- ---------------------------------------------------------------------------
create table material_shares (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null default auth.uid() references auth.users (id),
  batch_id uuid references batches (id) on delete set null,
  student_ids uuid[] not null default '{}',
  note text,
  message_text text not null,
  shared_at timestamptz not null default now()
);

create table material_share_items (
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references material_shares (id) on delete cascade,
  material_id uuid not null references materials (id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Row Level Security: every table is scoped to the owning tutor.
-- ---------------------------------------------------------------------------
alter table students enable row level security;
alter table batches enable row level security;
alter table batch_schedule_slots enable row level security;
alter table enrollments enable row level security;
alter table attendance enable row level security;
alter table payments enable row level security;
alter table materials enable row level security;
alter table material_shares enable row level security;
alter table material_share_items enable row level security;

create policy "tutor owns students" on students
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns batches" on batches
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns batch_schedule_slots" on batch_schedule_slots
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns enrollments" on enrollments
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns attendance" on attendance
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns payments" on payments
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns materials" on materials
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns material_shares" on material_shares
  for all using (tutor_id = auth.uid()) with check (tutor_id = auth.uid());

create policy "tutor owns material_share_items" on material_share_items
  for all using (
    exists (
      select 1 from material_shares s
      where s.id = material_share_items.share_id and s.tutor_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from material_shares s
      where s.id = material_share_items.share_id and s.tutor_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Helpful indexes
-- ---------------------------------------------------------------------------
create index students_tutor_idx on students (tutor_id);
create index batches_tutor_idx on batches (tutor_id);
create index batch_schedule_slots_batch_idx on batch_schedule_slots (batch_id);
create index enrollments_student_idx on enrollments (student_id);
create index enrollments_batch_idx on enrollments (batch_id);
create index attendance_enrollment_idx on attendance (enrollment_id);
create index attendance_class_date_idx on attendance (class_date);
create index payments_enrollment_idx on payments (enrollment_id);
create index materials_tutor_idx on materials (tutor_id);

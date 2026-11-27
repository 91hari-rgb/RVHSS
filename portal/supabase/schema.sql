-- =========================================================
-- RVHSS Chokli staff portal: database schema for Supabase
-- Run once in Supabase → SQL Editor.
-- =========================================================

-- Staff profiles. One row per staff login (id = auth user id).
create table if not exists public.staff (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null,
  role        text not null default 'teacher' check (role in ('admin','teacher')),
  classes     text default '',          -- e.g. '8A, 10B' (classes this teacher handles)
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.students (
  id              uuid primary key default gen_random_uuid(),
  admission_no    text not null unique,
  name            text not null,
  class           text not null,          -- '5'..'10', '11' (Plus One), '12' (Plus Two)
  division        text not null,
  roll_no         int,
  medium          text default 'Malayalam' check (medium in ('Malayalam','English')),
  gender          text,
  guardian_name   text,
  guardian_phone  text,
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);

create table if not exists public.attendance (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.students(id) on delete cascade,
  date         date not null,
  status       text not null check (status in ('present','absent','half_day','late')),
  reason       text,
  recorded_by  uuid references auth.users(id),
  recorded_at  timestamptz not null default now(),
  unique (student_id, date)
);

-- Continuous evaluation (assignments, projects, class tests …)
create table if not exists public.assessments (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students(id) on delete cascade,
  academic_year  text not null,
  term           text not null,
  subject        text not null,
  component      text not null,
  marks          numeric,
  max_marks      numeric not null,
  remark         text,
  recorded_by    uuid references auth.users(id),
  recorded_at    timestamptz not null default now(),
  unique (student_id, academic_year, term, subject, component)
);

create table if not exists public.exam_results (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students(id) on delete cascade,
  academic_year  text not null,
  exam           text not null,
  subject        text not null,
  marks          numeric,
  max_marks      numeric not null,
  grade          text,
  recorded_by    uuid references auth.users(id),
  recorded_at    timestamptz not null default now(),
  unique (student_id, academic_year, exam, subject)
);

create table if not exists public.activities (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students(id) on delete cascade,
  academic_year  text not null,
  category       text not null,
  event          text not null,
  item           text,
  level          text not null,
  result         text,
  grade          text,
  date           date,
  remarks        text,
  recorded_by    uuid references auth.users(id),
  recorded_at    timestamptz not null default now()
);

create index if not exists attendance_date_idx on public.attendance (date);
create index if not exists students_class_idx on public.students (class, division);

-- ---------- access rules ----------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and active);
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and active and role = 'admin');
$$;

alter table public.staff        enable row level security;
alter table public.students     enable row level security;
alter table public.attendance   enable row level security;
alter table public.assessments  enable row level security;
alter table public.exam_results enable row level security;
alter table public.activities   enable row level security;

-- Staff table: every staff member can read the list; only admins change it.
drop policy if exists staff_read  on public.staff;
drop policy if exists staff_admin on public.staff;
create policy staff_read  on public.staff for select using (public.is_staff());
create policy staff_admin on public.staff for all    using (public.is_admin()) with check (public.is_admin());

-- Records: staff can read, add and edit; only admins (HM / Principal) can delete.
do $$
declare t text;
begin
  foreach t in array array['students','attendance','assessments','exam_results','activities'] loop
    execute format('drop policy if exists %1$s_read on public.%1$s', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s', t);
    execute format('drop policy if exists %1$s_update on public.%1$s', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s', t);
    execute format('create policy %1$s_read   on public.%1$s for select using (public.is_staff())', t);
    execute format('create policy %1$s_insert on public.%1$s for insert with check (public.is_staff())', t);
    execute format('create policy %1$s_update on public.%1$s for update using (public.is_staff()) with check (public.is_staff())', t);
    execute format('create policy %1$s_delete on public.%1$s for delete using (public.is_admin())', t);
  end loop;
end $$;

-- ---------- adding staff ----------
-- 1. In Supabase → Authentication → Users, click "Invite user" (or "Add user") with the teacher's email.
-- 2. Then link the login to a staff profile, e.g.:
--    insert into public.staff (id, name, email, role, classes)
--    select id, 'Smitha N.', email, 'admin', '' from auth.users where email = 'hm@example.com';
--    insert into public.staff (id, name, email, role, classes)
--    select id, 'Class Teacher Name', email, 'teacher', '8A' from auth.users where email = 'teacher@example.com';
-- 3. In Authentication → Providers, turn OFF "Allow new users to sign up" so only invited staff can log in.

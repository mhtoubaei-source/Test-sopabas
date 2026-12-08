-- NEXUS Personal Life Operating System
-- Complete Normalized PostgreSQL Schema + RLS + Storage Policies for Supabase

create extension if not exists "pgcrypto";

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'کاربر نکسوس',
  role_title text default 'توسعه‌دهنده و پژوهشگر',
  avatar_url text,
  timezone text not null default 'Asia/Tehran',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. user_settings
create table if not exists public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  work_start_time text not null default '08:00',
  work_end_time text not null default '22:00',
  pomodoro_focus_minutes integer not null default 25,
  pomodoro_break_minutes integer not null default 5,
  ai_automation_level text not null default 'confirm' check (ai_automation_level in ('manual', 'confirm', 'auto_low_risk')),
  dashboard_widgets jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 3. categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  color text not null default '#4F46E5',
  module_type text not null default 'general',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 4. tags
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 5. goals
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  horizon text not null default 'monthly' check (horizon in ('long_term', 'medium_term', 'short_term', 'monthly', 'weekly', 'daily')),
  category text default 'شخصی',
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  start_date date not null,
  target_date date not null,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'archived')),
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. goal_milestones
create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  target_date date,
  is_completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  name text not null,
  description text default '',
  start_date date not null,
  deadline date,
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  status text not null default 'active' check (status in ('planning', 'active', 'on_hold', 'completed', 'cancelled')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 8. project_milestones
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  due_date date,
  is_completed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 9. tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  dependency_task_id uuid references public.tasks(id) on delete set null,
  title text not null,
  description text default '',
  category text default 'کار',
  priority text not null default 'medium' check (priority in ('urgent', 'high', 'medium', 'low')),
  start_date date,
  due_date date,
  scheduled_start_time text,
  estimated_minutes integer not null default 30,
  actual_minutes integer not null default 0,
  status text not null default 'todo' check (status in ('backlog', 'todo', 'in_progress', 'on_hold', 'completed', 'cancelled')),
  notes text default '',
  reminder_at timestamptz,
  recurrence_rule text not null default 'none' check (recurrence_rule in ('none', 'daily', 'weekly', 'monthly')),
  postponed_count integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 10. subtasks
create table if not exists public.subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  is_completed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 11. task_tags
create table if not exists public.task_tags (
  task_id uuid not null references public.tasks(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (task_id, tag_id)
);

-- 12. calendar_events
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text default '',
  event_date date not null,
  start_time text not null,
  end_time text not null,
  category text default 'برنامه',
  recurrence_rule text not null default 'none' check (recurrence_rule in ('none', 'daily', 'weekly', 'monthly')),
  reminder_minutes integer default 15,
  is_time_block boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 13. courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  instructor text default '',
  semester text default '',
  target_grade numeric(5,2),
  color text default '#4F46E5',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 14. subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 15. chapters
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  topics text[] not null default '{}',
  study_completion integer not null default 0 check (study_completion >= 0 and study_completion <= 100),
  mastery_level integer not null default 0 check (mastery_level >= 0 and mastery_level <= 100),
  next_review_date date,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 16. study_sessions
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete set null,
  session_date date not null,
  duration_minutes integer not null check (duration_minutes > 0),
  self_assessment_score integer not null default 70 check (self_assessment_score >= 0 and self_assessment_score <= 100),
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 17. exams
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  exam_date date not null,
  exam_time text default '09:00',
  syllabus text default '',
  readiness_score integer not null default 0 check (readiness_score >= 0 and readiness_score <= 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 18. assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  due_date date not null,
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'submitted', 'graded')),
  grade numeric(5,2),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 19. habits
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  target_frequency text not null default 'daily' check (target_frequency in ('daily', 'weekly', 'custom')),
  target_days integer[] not null default '{0,1,2,3,4,5,6}',
  weekly_target_count integer not null default 7,
  category text default 'سلامت',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 20. habit_logs
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  log_date date not null,
  completed boolean not null default true,
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (habit_id, log_date)
);

-- 21. focus_sessions
create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  mode text not null default 'pomodoro' check (mode in ('pomodoro', 'custom', 'stopwatch', 'break')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_minutes integer not null check (duration_minutes >= 0),
  focus_rating integer check (focus_rating >= 1 and focus_rating <= 5),
  notes text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 22. time_entries
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  entry_date date not null,
  start_time text not null,
  end_time text not null,
  duration_minutes integer not null,
  description text default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 23. notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  title text not null,
  content text not null default '',
  category text default 'عمومی',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 24. attachments
create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  entity_type text not null check (entity_type in ('project', 'task', 'course', 'note', 'profile')),
  entity_id uuid not null,
  file_name text not null,
  file_size integer not null default 0,
  mime_type text not null,
  storage_path text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 25. notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  severity text not null default 'info' check (severity in ('info', 'warning', 'urgent', 'success')),
  is_read boolean not null default false,
  action_module text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 26. ai_recommendations
create table if not exists public.ai_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subsystem text not null check (subsystem in ('planner', 'analyst', 'coach', 'study', 'prediction')),
  title text not null,
  summary text not null,
  suggested_action jsonb,
  status text not null default 'pending' check (status in ('pending', 'applied', 'dismissed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 27. ai_action_logs
create table if not exists public.ai_action_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subsystem text not null,
  action_title text not null,
  details text default '',
  automated boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 28. performance_reports
create table if not exists public.performance_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  period_type text not null check (period_type in ('daily', 'weekly', 'monthly', 'yearly')),
  period_start date not null,
  period_end date not null,
  productivity_score integer not null,
  metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Indexes for query speed
create index if not exists idx_tasks_user_due on public.tasks(user_id, due_date);
create index if not exists idx_tasks_user_status on public.tasks(user_id, status);
create index if not exists idx_calendar_events_user_date on public.calendar_events(user_id, event_date);
create index if not exists idx_habit_logs_habit_date on public.habit_logs(habit_id, log_date);
create index if not exists idx_focus_sessions_user_started on public.focus_sessions(user_id, started_at);
create index if not exists idx_study_sessions_user_date on public.study_sessions(user_id, session_date);
create index if not exists idx_notes_user_updated on public.notes(user_id, updated_at desc);

-- updated_at triggers
do $$
declare
  t text;
begin
  for t in select unnest(array[
    'profiles','user_settings','categories','tags','goals','goal_milestones',
    'projects','project_milestones','tasks','subtasks','calendar_events',
    'courses','subjects','chapters','study_sessions','exams','assignments',
    'habits','habit_logs','focus_sessions','time_entries','notes','attachments',
    'notifications','ai_recommendations','ai_action_logs','performance_reports'
  ]) loop
    execute format('drop trigger if exists set_updated_at_%I on public.%I;', t, t);
    execute format('create trigger set_updated_at_%I before update on public.%I for each row execute function public.handle_updated_at();', t, t);
  end loop;
end $$;

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.projects enable row level security;
alter table public.project_milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.subtasks enable row level security;
alter table public.task_tags enable row level security;
alter table public.calendar_events enable row level security;
alter table public.courses enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.study_sessions enable row level security;
alter table public.exams enable row level security;
alter table public.assignments enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.focus_sessions enable row level security;
alter table public.time_entries enable row level security;
alter table public.notes enable row level security;
alter table public.attachments enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_recommendations enable row level security;
alter table public.ai_action_logs enable row level security;
alter table public.performance_reports enable row level security;

create policy "profiles_self_access" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare
  t text;
begin
  for t in select unnest(array[
    'user_settings','categories','tags','goals','goal_milestones',
    'projects','project_milestones','tasks','subtasks','task_tags','calendar_events',
    'courses','subjects','chapters','study_sessions','exams','assignments',
    'habits','habit_logs','focus_sessions','time_entries','notes','attachments',
    'notifications','ai_recommendations','ai_action_logs','performance_reports'
  ]) loop
    execute format('drop policy if exists "%I_owner_policy" on public.%I;', t, t);
    execute format('create policy "%I_owner_policy" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t, t);
  end loop;
end $$;

-- Storage buckets and access policies
insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', true),
  ('study-materials', 'study-materials', false),
  ('attachments', 'attachments', false)
on conflict (id) do nothing;

create policy "Avatar owner access" on storage.objects
  for all using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Study materials owner access" on storage.objects
  for all using (bucket_id = 'study-materials' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'study-materials' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Attachments owner access" on storage.objects
  for all using (bucket_id = 'attachments' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'attachments' and auth.uid()::text = (storage.foldername(name))[1]);

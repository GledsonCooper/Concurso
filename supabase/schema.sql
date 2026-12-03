-- Simulados Curitiba — esquema do banco (rode no SQL Editor do Supabase)
-- As questões ficam no código (data/questions.json); o banco guarda só os dados de cada usuário.

create table if not exists public.quiz_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  mode text not null check (mode in ('completo', 'materia', 'aleatorio', 'erradas')),
  title text not null,
  filters jsonb not null default '{}'::jsonb,
  question_ids text[] not null,
  exam_mode boolean not null default false,       -- true = explicações só no final (simulado completo)
  time_limit_sec integer,                          -- null = sem limite
  current_index integer not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  total integer not null,
  correct integer,
  score numeric(6, 2)
);

create index if not exists quiz_sessions_user_idx on public.quiz_sessions (user_id, started_at desc);

create table if not exists public.answers (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.quiz_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id text not null,
  subject text not null,
  topic text,
  chosen text not null,
  is_correct boolean not null,
  time_ms integer,
  answered_at timestamptz not null default now(),
  unique (session_id, question_id)
);

create index if not exists answers_user_idx on public.answers (user_id, answered_at desc);
create index if not exists answers_user_question_idx on public.answers (user_id, question_id, answered_at desc);

alter table public.quiz_sessions enable row level security;
alter table public.answers enable row level security;

drop policy if exists "sessions: dono lê" on public.quiz_sessions;
drop policy if exists "sessions: dono cria" on public.quiz_sessions;
drop policy if exists "sessions: dono altera" on public.quiz_sessions;
drop policy if exists "sessions: dono apaga" on public.quiz_sessions;
create policy "sessions: dono lê" on public.quiz_sessions for select using (auth.uid() = user_id);
create policy "sessions: dono cria" on public.quiz_sessions for insert with check (auth.uid() = user_id);
create policy "sessions: dono altera" on public.quiz_sessions for update using (auth.uid() = user_id);
create policy "sessions: dono apaga" on public.quiz_sessions for delete using (auth.uid() = user_id);

drop policy if exists "answers: dono lê" on public.answers;
drop policy if exists "answers: dono cria" on public.answers;
drop policy if exists "answers: dono altera" on public.answers;
create policy "answers: dono lê" on public.answers for select using (auth.uid() = user_id);
create policy "answers: dono cria" on public.answers for insert with check (
  auth.uid() = user_id
  and exists (select 1 from public.quiz_sessions s where s.id = session_id and s.user_id = auth.uid())
);
create policy "answers: dono altera" on public.answers for update using (auth.uid() = user_id);

-- Última resposta de cada questão por usuário (usada em "Refazer erradas")
create or replace view public.latest_answers with (security_invoker = true) as
select distinct on (user_id, question_id)
  user_id, question_id, subject, topic, chosen, is_correct, answered_at
from public.answers
order by user_id, question_id, answered_at desc;

-- Permissões (o Supabase já concede por padrão; mantidas aqui por segurança)
grant select, insert, update, delete on public.quiz_sessions to authenticated;
grant select, insert, update, delete on public.answers to authenticated;
grant select on public.latest_answers to authenticated;

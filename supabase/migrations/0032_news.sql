-- Новости площадки: администратор пишет, все читают.
--
-- Файл можно запускать повторно: он ничего не удаляет.

create table if not exists public.news (
  id          bigint generated always as identity primary key,
  title       text not null check (char_length(title) between 1 and 120),
  body        text not null check (char_length(body) between 1 and 3000),
  -- Узбекский текст необязателен: нет его — показываем русский
  title_uz    text check (char_length(title_uz) <= 120),
  body_uz     text check (char_length(body_uz) <= 3000),
  audience    text not null default 'all' check (audience in ('all', 'sellers')),
  -- До какой мастерской дошла рассылка в Telegram. Пусто — не рассылали.
  -- Рассылаем частями, и по этой отметке никто не получит новость дважды.
  tg_cursor   bigint,
  tg_sent     integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists news_created_idx on public.news (created_at desc);

alter table public.news enable row level security;

-- Мастер или администратор? Отдельной функцией, потому что гостю читать
-- таблицу profiles нельзя, и проверка прямо в правиле ломала бы ему страницу.
create or replace function public.is_master()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('seller', 'admin')
  );
$$;
revoke all on function public.is_master() from public;
grant execute on function public.is_master() to anon, authenticated;

-- Общие новости видит каждый, даже гость. Новости для мастеров —
-- только мастера и администратор.
drop policy if exists "everyone reads news" on public.news;
create policy "everyone reads news"
  on public.news for select to anon, authenticated
  using (audience = 'all' or public.is_master());

-- Пишет, правит и удаляет только администратор
drop policy if exists "admin writes news" on public.news;
create policy "admin writes news"
  on public.news for insert to authenticated with check (public.is_admin());

drop policy if exists "admin updates news" on public.news;
create policy "admin updates news"
  on public.news for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin deletes news" on public.news;
create policy "admin deletes news"
  on public.news for delete to authenticated using (public.is_admin());

revoke all on public.news from anon, authenticated;
grant select on public.news to anon, authenticated;
grant insert, update, delete on public.news to authenticated;

-- Сайт видит новую таблицу сразу, а не через несколько минут
notify pgrst, 'reload schema';

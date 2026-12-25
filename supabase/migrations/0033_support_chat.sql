-- Поддержка становится перепиской.
--
-- Раньше разговор с помощником жил только в браузере, а к администратору
-- попадал, если человек сам его позвал. Ответить можно было лишь письмом.
-- Теперь каждый разговор хранится здесь: администратор видит его целиком,
-- отвечает прямо в панели, а человек читает ответ на сайте.
--
-- Файл можно запускать повторно: он ничего не удаляет.

alter table public.support_tickets
  -- Ключ гостя. Аккаунта у него нет, и свой разговор он узнаёт по этому
  -- длинному случайному номеру: он лежит только в его браузере.
  add column if not exists access_key  uuid not null default gen_random_uuid(),
  -- Администратор ответил, а человек ещё не прочитал
  add column if not exists user_unread boolean not null default false;

-- ai       — отвечает помощник, администратора не звали
-- open     — человек ждёт администратора
-- answered — администратор ответил
-- done     — разговор закрыт
alter table public.support_tickets drop constraint if exists support_tickets_status_check;
alter table public.support_tickets add constraint support_tickets_status_check
  check (status in ('ai', 'open', 'answered', 'done'));

create unique index if not exists support_tickets_key_idx on public.support_tickets (access_key);
create index if not exists support_tickets_user_idx on public.support_tickets (user_id, id desc);
create index if not exists support_tickets_updated_idx on public.support_tickets (updated_at desc);

-- -------------------------------------------------------------
-- Служебное: найти разговор и показать его. Напрямую их не вызвать.
-- -------------------------------------------------------------

-- Чужой разговор не отдаём, даже если ключ остался в общем браузере:
-- начатый из аккаунта открывается только из этого же аккаунта.
create or replace function public.support_find(p_key uuid)
returns bigint language sql stable security definer set search_path to 'public' as $$
  select id from public.support_tickets
  where (access_key = p_key and (user_id is null or user_id = auth.uid()))
     or (p_key is null and auth.uid() is not null and user_id = auth.uid())
  order by id desc limit 1;
$$;

create or replace function public.support_view(p_id bigint)
returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('id', id, 'key', access_key, 'status', status,
                            'unread', user_unread, 'messages', transcript)
  from public.support_tickets where id = p_id;
$$;

create or replace function public.support_message(p_role text, p_text text)
returns jsonb language sql stable set search_path to 'public' as $$
  select jsonb_build_object('role', p_role, 'text', p_text, 'at', now());
$$;

revoke all on function public.support_find(uuid) from public, anon, authenticated;
revoke all on function public.support_view(bigint) from public, anon, authenticated;
revoke all on function public.support_message(text, text) from public, anon, authenticated;

-- -------------------------------------------------------------
-- Человек пишет
-- -------------------------------------------------------------
create or replace function public.support_say(p_key uuid, p_text text, p_page text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_text text := trim(coalesce(p_text, ''));
  v_id   bigint;
  v_row  public.support_tickets;
begin
  if v_text = '' then raise exception 'Напишите сообщение'; end if;
  if length(v_text) > 1200 then raise exception 'Слишком длинное сообщение'; end if;

  v_id := public.support_find(p_key);
  if v_id is not null then
    select * into v_row from public.support_tickets where id = v_id for update;
  end if;

  -- Разговора ещё нет, или он разросся: начинаем новый
  if v_id is null or jsonb_array_length(v_row.transcript) >= 200 then
    -- Заслон от программ, которые заводят разговоры тысячами
    if (select count(*) from public.support_tickets where created_at > now() - interval '1 hour') >= 300 then
      raise exception 'Сейчас слишком много обращений. Попробуйте через час';
    end if;
    insert into public.support_tickets (user_id, page, status, transcript)
    values (auth.uid(), left(coalesce(p_page, ''), 200), 'ai',
            jsonb_build_array(public.support_message('user', v_text)))
    returning id into v_id;
    return public.support_view(v_id) || jsonb_build_object('reopened', false);
  end if;

  if (select count(*) from jsonb_array_elements(v_row.transcript) m
      where m ->> 'role' = 'user' and (m ->> 'at')::timestamptz > now() - interval '1 minute') >= 12 then
    raise exception 'Слишком много сообщений подряд. Подождите минуту';
  end if;

  update public.support_tickets set
    transcript = v_row.transcript || public.support_message('user', v_text),
    -- С администратором уже говорят — помощник не вмешивается.
    -- Закрытый разговор снова начинает помощник.
    status = case when v_row.status in ('open', 'answered') then 'open' else 'ai' end,
    user_id = coalesce(v_row.user_id, auth.uid()),
    user_unread = false,
    updated_at = now()
  where id = v_id;

  return public.support_view(v_id) || jsonb_build_object('reopened', v_row.status = 'answered');
end;
$function$;

-- Ответ помощника. Пока он думал, мог ответить администратор — тогда молчим.
create or replace function public.support_ai_reply(p_key uuid, p_text text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_id bigint := public.support_find(p_key);
begin
  if p_key is null or v_id is null or trim(coalesce(p_text, '')) = '' then return null; end if;
  update public.support_tickets set
    transcript = transcript || public.support_message('assistant', left(trim(p_text), 4000)),
    updated_at = now()
  where id = v_id and status = 'ai' and jsonb_array_length(transcript) < 400;
  return public.support_view(v_id);
end;
$function$;

-- Помощник не справился — зовём администратора
create or replace function public.support_call_admin(p_key uuid, p_contact text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_id bigint := public.support_find(p_key);
begin
  if v_id is null then raise exception 'Сначала напишите вопрос'; end if;
  update public.support_tickets set
    status = 'open',
    contact = coalesce(nullif(left(trim(coalesce(p_contact, '')), 200), ''), contact),
    updated_at = now()
  where id = v_id;
  return public.support_view(v_id);
end;
$function$;

-- Прочитать свой разговор. p_seen — человек его действительно открыл.
create or replace function public.support_read(p_key uuid, p_seen boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_id bigint := public.support_find(p_key);
begin
  if v_id is null then return null; end if;
  if p_seen then
    update public.support_tickets set user_unread = false where id = v_id and user_unread;
  end if;
  return public.support_view(v_id);
end;
$function$;

-- -------------------------------------------------------------
-- Администратор отвечает
-- -------------------------------------------------------------
create or replace function public.support_admin_reply(p_id bigint, p_text text)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_user uuid;
begin
  if not public.is_admin() then raise exception 'Отвечать может только администратор'; end if;
  if trim(coalesce(p_text, '')) = '' then raise exception 'Напишите ответ'; end if;

  update public.support_tickets set
    transcript = transcript || public.support_message('admin', left(trim(p_text), 4000)),
    status = 'answered',
    user_unread = true,
    updated_at = now()
  where id = p_id
  returning user_id into v_user;
  if not found then raise exception 'Разговор не найден'; end if;

  return jsonb_build_object('user_id', v_user);
end;
$function$;

-- Старый способ позвать администратора ещё живёт у тех, кто не обновил
-- страницу. Чужих ролей в переписке не принимаем: иначе можно было бы
-- прислать разговор, где «администратор» уже что-то пообещал.
create or replace function public.create_support_ticket(p_contact text, p_page text, p_transcript jsonb)
returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare
  v_id bigint;
  v_clean jsonb;
begin
  if jsonb_typeof(p_transcript) is distinct from 'array' or jsonb_array_length(p_transcript) = 0 then
    raise exception 'Пустое обращение';
  end if;
  if jsonb_array_length(p_transcript) > 40 or length(p_transcript::text) > 60000 then
    raise exception 'Слишком длинное обращение';
  end if;

  select jsonb_agg(jsonb_build_object(
           'role', case when m ->> 'role' = 'assistant' then 'assistant' else 'user' end,
           'text', left(coalesce(m ->> 'text', ''), 4000)) order by n)
    into v_clean
  from jsonb_array_elements(p_transcript) with ordinality as x(m, n);

  insert into public.support_tickets (user_id, contact, page, transcript)
  values (auth.uid(), left(coalesce(p_contact, ''), 200), left(coalesce(p_page, ''), 200), v_clean)
  returning id into v_id;
  return v_id;
end;
$function$;

revoke all on function public.support_say(uuid, text, text) from public;
revoke all on function public.support_ai_reply(uuid, text) from public;
revoke all on function public.support_call_admin(uuid, text) from public;
revoke all on function public.support_read(uuid, boolean) from public;
revoke all on function public.support_admin_reply(bigint, text) from public, anon;
grant execute on function public.support_say(uuid, text, text) to anon, authenticated;
grant execute on function public.support_ai_reply(uuid, text) to anon, authenticated;
grant execute on function public.support_call_admin(uuid, text) to anon, authenticated;
grant execute on function public.support_read(uuid, boolean) to anon, authenticated;
grant execute on function public.support_admin_reply(bigint, text) to authenticated;

notify pgrst, 'reload schema';

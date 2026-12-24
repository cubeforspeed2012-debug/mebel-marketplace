-- Закрываем дыры, найденные при полной проверке в декабре 2026.
--
-- Ключ сайта лежит в браузере у каждого посетителя, и с ним можно говорить
-- с базой напрямую, минуя наши формы. Поэтому всё, что запрещает форма,
-- обязана запрещать и сама база. В нескольких местах она этого не делала.
--
-- Файл можно запускать повторно и на работающем сайте: он ничего не удаляет,
-- и код сайта под него менять не нужно.

-- -------------------------------------------------------------
-- 1. ЛЮБОЙ МОГ ЗАРЕГИСТРИРОВАТЬСЯ АДМИНИСТРАТОРОМ
--
-- Роль при регистрации бралась из данных, которые присылает сам человек.
-- Форма шлёт только «мастер» или «покупатель», но запросом мимо формы можно
-- было прислать admin — и получить всю панель управления: чужие телефоны,
-- клиентов, удаление аккаунтов. Сторож роли стоял только на изменение
-- профиля, а при регистрации профиль создаётся, и он молчал.
-- -------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_name  text := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  v_phone text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), new.phone);
  -- Из присланного верим только слову «мастер». Всё прочее — покупатель.
  v_role  text := case when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller' else 'buyer' end;
  v_terms boolean := coalesce(new.raw_user_meta_data ->> 'terms_accepted', '') = 'true';
begin
  insert into public.profiles (id, role, full_name, phone, onboarded, terms_accepted_at)
  values (
    new.id,
    v_role,
    v_name,
    v_phone,
    (v_name is not null and v_phone is not null),
    case when v_terms then now() end
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- -------------------------------------------------------------
-- 2. СЛУЖЕБНЫЕ ПОЛЯ — ТОЛЬКО ДЛЯ СЛУЖЕБНОГО КОДА
--
-- Сторожа стояли на изменение, но не на создание: мастер мог завести
-- мастерскую сразу одобренной, поднятой в каталоге и с отметкой «номер
-- проверен». А ещё — нарисовать себе рейтинг, просмотры и бесплатно
-- поднять работу.
--
-- Эти функции нарочно БЕЗ security definer: тогда current_user показывает,
-- кто пришёл на самом деле. Запрос из браузера идёт от anon или
-- authenticated, а наши функции (подсчёт отзывов, просмотров, привязка
-- Telegram) работают от владельца базы — их сторож пропускает.
-- -------------------------------------------------------------
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;

  if coalesce(new.role, '') not in ('buyer', 'seller') then
    new.role := 'buyer';
  end if;
  return new;
end;
$function$;

drop trigger if exists profiles_guard_insert on public.profiles;
create trigger profiles_guard_insert
  before insert on public.profiles
  for each row execute function public.guard_profile_fields();

create or replace function public.guard_company_service_fields()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status                := 'pending';
    new.phone_verified        := false;
    new.boosted_until         := null;
    new.moderation_note       := null;
    new.views_count           := 0;
    new.rating_avg            := 0;
    new.rating_count          := 0;
    new.telegram_chat_id      := null;
    new.telegram_link_code    := null;
    new.telegram_link_expires := null;
  else
    new.moderation_note := old.moderation_note;
    new.views_count     := old.views_count;
    new.rating_avg      := old.rating_avg;
    new.rating_count    := old.rating_count;
  end if;
  return new;
end;
$function$;

drop trigger if exists companies_guard_service_fields on public.companies;
create trigger companies_guard_service_fields
  before insert or update on public.companies
  for each row execute function public.guard_company_service_fields();

create or replace function public.guard_product_service_fields()
returns trigger
language plpgsql
set search_path to 'public'
as $function$
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.boosted_until := null;
    new.views_count   := 0;
  else
    new.boosted_until := old.boosted_until;
    new.views_count   := old.views_count;
  end if;
  return new;
end;
$function$;

drop trigger if exists products_guard_service_fields on public.products;
create trigger products_guard_service_fields
  before insert or update on public.products
  for each row execute function public.guard_product_service_fields();

revoke all on function public.guard_profile_fields()         from public, anon, authenticated;
revoke all on function public.guard_company_service_fields() from public, anon, authenticated;
revoke all on function public.guard_product_service_fields() from public, anon, authenticated;

-- -------------------------------------------------------------
-- 3. ЗАЯВКА НА ПРОДВИЖЕНИЕ: СУММУ СТАВИТ БАЗА
--
-- Срок и сумма приходили из запроса. Заявку «десять лет за 1 сум»
-- администратор мог подтвердить не глядя. Тарифы — те же, что в lib/boost.ts.
-- -------------------------------------------------------------
create or replace function public.guard_promotion_insert()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if public.is_admin() then
    return new;
  end if;

  new.status           := 'pending';
  new.payment_ref      := null;
  new.payment_provider := 'manual';
  new.kind             := 'boost';
  new.currency         := 'UZS';
  new.amount := case new.hours
    when 5   then 15000
    when 24  then 45000
    when 168 then 200000
  end;

  if new.amount is null then
    raise exception 'Выберите тариф';
  end if;

  if new.product_id is not null and not exists (
    select 1 from public.products p
     where p.id = new.product_id and p.company_id = new.company_id
  ) then
    raise exception 'Товар не найден';
  end if;

  return new;
end;
$function$;

revoke all on function public.guard_promotion_insert() from public, anon, authenticated;

-- -------------------------------------------------------------
-- 4. КОД ПРИВЯЗКИ TELEGRAM МОЖНО БЫЛО ПОДСМОТРЕТЬ
--
-- Код лежал в мастерской открытым текстом, а строку открытой мастерской
-- читает любой вошедший. За 15 минут, пока код живёт, чужой человек мог
-- привязать к мастерской свой чат и получать заявки с телефонами клиентов.
-- Теперь храним отпечаток: по нему код проверить можно, а узнать нельзя.
-- -------------------------------------------------------------
create or replace function public.ensure_telegram_code()
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_company bigint;
  v_code    text;
begin
  select id into v_company
    from public.companies
   where owner_user_id = auth.uid()
   limit 1;

  if v_company is null then
    raise exception 'Сначала создайте мастерскую';
  end if;

  v_code := replace(gen_random_uuid()::text, '-', '');

  perform set_config('app.telegram', 'link', true);

  update public.companies
     set telegram_link_code    = encode(sha256(convert_to(v_code, 'UTF8')), 'hex'),
         telegram_link_expires = now() + interval '15 minutes'
   where id = v_company;

  perform set_config('app.telegram', '', true);

  return v_code;
end;
$function$;

create or replace function public.link_telegram(p_code text, p_chat_id text)
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_name text;
begin
  if length(coalesce(p_code, '')) <> 32 or length(coalesce(p_chat_id, '')) < 3 then
    return null;
  end if;

  perform set_config('app.telegram', 'link', true);

  update public.companies
     set telegram_chat_id      = p_chat_id,
         telegram_link_code    = null,
         telegram_link_expires = null
   where telegram_link_code = encode(sha256(convert_to(p_code, 'UTF8')), 'hex')
     and telegram_link_expires > now()
  returning name into v_name;

  perform set_config('app.telegram', '', true);

  return v_name;
end;
$function$;

-- -------------------------------------------------------------
-- 5. АДМИНИСТРАТОР НЕ ВИДЕЛ ФОТО РАБОТ НА ПРОВЕРКЕ
--
-- Фото работы видел только её хозяин, а остальные — после одобрения.
-- Администратор тоже попадал в «остальные»: в разделе «Одобрение» работы
-- приходили без фотографий, и решать приходилось вслепую. То же с
-- портфолио мастерской, которая ещё ждёт проверки.
-- -------------------------------------------------------------
drop policy if exists "admin reads all product images" on public.product_images;
create policy "admin reads all product images"
  on public.product_images for select to authenticated
  using (public.is_admin());

drop policy if exists "admin reads all portfolio photos" on public.portfolio_photos;
create policy "admin reads all portfolio photos"
  on public.portfolio_photos for select to authenticated
  using (public.is_admin());

-- -------------------------------------------------------------
-- 6. КТО СЕЙЧАС АДМИНИСТРАТОР
--
-- Дыра из пункта 1 была открыта с самого начала, поэтому после запуска
-- посмотрите на список. Здесь должны быть только вы.
-- -------------------------------------------------------------
select u.email, u.created_at as registered, u.last_sign_in_at as last_login
  from public.profiles p
  join auth.users u on u.id = p.id
 where p.role = 'admin'
 order by u.created_at;

-- V7.9: đếm số ảnh món ăn mỗi người gửi AI mỗi ngày, để không vượt gói miễn phí.
-- Chỉ Edge Function "nhan-mon" (service_role) đọc/ghi được. Trình duyệt không chạm tới bảng và hàm này.
create table if not exists public.ai_photo_usage (
  used_on date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  used integer not null default 0 check (used >= 0),
  primary key (used_on, user_id)
);
create index if not exists ai_photo_usage_user_idx on public.ai_photo_usage (user_id);
alter table public.ai_photo_usage enable row level security;
revoke all on public.ai_photo_usage from public, anon, authenticated;
grant select, insert, update, delete on public.ai_photo_usage to service_role;

-- Số ảnh còn lại hôm nay (giờ Việt Nam) của một người, đã tính cả giới hạn chung.
create or replace function public.ai_photo_left(p_user uuid, p_user_max integer, p_all_max integer)
returns integer language sql stable security invoker set search_path = '' as $$
  select greatest(0, least(
    p_user_max - coalesce(sum(used) filter (where user_id = p_user), 0),
    p_all_max - coalesce(sum(used), 0)))::integer
  from public.ai_photo_usage
  where used_on = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

-- Trừ một lượt. Trả về số lượt còn lại; -1 = người này hết lượt; -2 = cả app hết lượt hôm nay.
create or replace function public.ai_photo_take(p_user uuid, p_user_max integer, p_all_max integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; mine integer; everyone integer;
begin
  -- Khóa để hai ảnh gửi cùng lúc không cùng lọt qua giới hạn.
  perform pg_advisory_xact_lock(hashtext('ai_photo_take'));
  delete from public.ai_photo_usage where used_on < d - 7;
  select coalesce(sum(used) filter (where user_id = p_user), 0), coalesce(sum(used), 0)
    into mine, everyone from public.ai_photo_usage where used_on = d;
  if mine >= p_user_max then return -1; end if;
  if everyone >= p_all_max then return -2; end if;
  insert into public.ai_photo_usage (used_on, user_id, used) values (d, p_user, 1)
    on conflict (used_on, user_id) do update set used = public.ai_photo_usage.used + 1;
  return least(p_user_max - mine, p_all_max - everyone) - 1;
end;
$$;

-- Trả lại lượt khi AI lỗi.
create or replace function public.ai_photo_give_back(p_user uuid)
returns void language sql security invoker set search_path = '' as $$
  update public.ai_photo_usage set used = used - 1
  where user_id = p_user and used > 0 and used_on = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

revoke all on function public.ai_photo_left(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.ai_photo_take(uuid, integer, integer) from public, anon, authenticated;
revoke all on function public.ai_photo_give_back(uuid) from public, anon, authenticated;
grant execute on function public.ai_photo_left(uuid, integer, integer) to service_role;
grant execute on function public.ai_photo_take(uuid, integer, integer) to service_role;
grant execute on function public.ai_photo_give_back(uuid) to service_role;

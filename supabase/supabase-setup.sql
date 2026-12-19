-- =====================================================================
--  Hán ngữ cùng Momo · Supabase setup
--  Chạy toàn bộ file này trong Supabase Dashboard → SQL Editor → New query → Run
-- =====================================================================

-- 1) Bảng lưu tiến độ: mỗi tài khoản một dòng
create table if not exists public.hanngu_progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  p_json     text,                -- tiến độ học (JSON dạng chuỗi)
  p_ts       bigint default 0,    -- thời điểm cập nhật tiến độ (ms)
  c_json     text,                -- bộ đề tự nhập (JSON dạng chuỗi)
  c_ts       bigint default 0,    -- thời điểm cập nhật bộ đề (ms)
  updated_at timestamptz not null default now()
);

-- Tự cập nhật cột updated_at mỗi lần sửa
create or replace function public.touch_hanngu_progress()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_touch_hanngu_progress on public.hanngu_progress;
create trigger trg_touch_hanngu_progress
  before update on public.hanngu_progress
  for each row execute function public.touch_hanngu_progress();

-- 2) Bảo mật theo dòng (RLS): mỗi người chỉ đọc / ghi được dòng của chính mình
alter table public.hanngu_progress enable row level security;

drop policy if exists "hanngu_progress_select_own" on public.hanngu_progress;
create policy "hanngu_progress_select_own" on public.hanngu_progress
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "hanngu_progress_insert_own" on public.hanngu_progress;
create policy "hanngu_progress_insert_own" on public.hanngu_progress
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "hanngu_progress_update_own" on public.hanngu_progress;
create policy "hanngu_progress_update_own" on public.hanngu_progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "hanngu_progress_delete_own" on public.hanngu_progress;
create policy "hanngu_progress_delete_own" on public.hanngu_progress
  for delete to authenticated using (auth.uid() = user_id);

-- 3) Bật Realtime để máy này thấy ngay thay đổi từ máy kia
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hanngu_progress'
  ) then
    alter publication supabase_realtime add table public.hanngu_progress;
  end if;
end $$;

-- Cấp quyền cho người dùng đã đăng nhập (RLS vẫn giới hạn mỗi người chỉ thấy dòng của mình)
grant select, insert, update, delete on public.hanngu_progress to authenticated;

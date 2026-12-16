-- v16: 관리자 설정에서 크루 비밀번호(숫자 4자리) 보기
-- 지금까지는 암호화(pin_hash)로만 저장돼 있어 볼 수 없었어요.
-- 1) pin_plain 칸 추가  2) (v16b에서 기존 비밀번호 채움)  3) 앞으로 저장할 때도 같이 기록
-- 4) 관리자만 읽는 ag_member_pins 함수
-- 이 파일은 빠르게 끝나요. 기존 비밀번호 채우기는 v16b_pin_recover.sql 을 이어서 실행해요.

alter table ag_members add column if not exists pin_plain text;

create or replace function ag_member_save(p_token text, p_id uuid, p_name text, p_role text, p_pin text, p_sort int, p_active boolean) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare m ag_members; v_id uuid;
begin
  m := ag__admin(p_token);
  if coalesce(trim(p_name), '') = '' then raise exception '이름을 적어 주세요'; end if;
  if p_role not in ('admin', 'manager', 'crew') then raise exception 'BAD_ROLE'; end if;
  if p_pin is not null and p_pin !~ '^[0-9]{4}$' then raise exception '비밀번호는 숫자 4자리예요'; end if;
  if p_id = m.id and (p_role <> 'admin' or not coalesce(p_active, true)) then raise exception '내 계정은 관리자에서 뺄 수 없어요'; end if;
  if p_id is null then
    if p_pin is null then raise exception '비밀번호 4자리를 정해 주세요'; end if;
    insert into ag_members(name, role, pin_hash, pin_plain, sort, active)
    values (trim(p_name), p_role, crypt(p_pin, gen_salt('bf')), p_pin, coalesce(p_sort, 99), coalesce(p_active, true))
    returning id into v_id;
  else
    update ag_members set name = trim(p_name), role = p_role, sort = coalesce(p_sort, sort), active = coalesce(p_active, active),
           pin_hash = case when p_pin is null then pin_hash else crypt(p_pin, gen_salt('bf')) end,
           pin_plain = case when p_pin is null then pin_plain else p_pin end,
           fails = case when p_pin is null then fails else 0 end,
           locked_until = case when p_pin is null then locked_until else null end
     where id = p_id returning id into v_id;
    if p_pin is not null or not coalesce(p_active, true) then delete from ag_sessions where member_id = p_id and member_id <> m.id; end if;
  end if;
  return v_id;
end $$;

create or replace function ag_member_pin(p_token text, p_id uuid, p_pin text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare m ag_members;
begin
  m := ag__admin(p_token);
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then raise exception '비밀번호는 숫자 4자리예요'; end if;
  update ag_members set pin_hash = crypt(p_pin, gen_salt('bf')), pin_plain = p_pin, fails = 0, locked_until = null where id = p_id;
  if not found then raise exception '크루를 찾지 못했어요'; end if;
  delete from ag_sessions where member_id = p_id and member_id <> m.id;
end $$;

-- 관리자만: 크루별 현재 비밀번호
create or replace function ag_member_pins(p_token text) returns table(id uuid, pin text)
language plpgsql security definer set search_path = public, extensions as $$
declare m ag_members;
begin
  m := ag__admin(p_token);
  return query select a.id, a.pin_plain from ag_members a;
end $$;

grant execute on function ag_member_save(text, uuid, text, text, text, int, boolean), ag_member_pin(text, uuid, text), ag_member_pins(text) to anon, authenticated;

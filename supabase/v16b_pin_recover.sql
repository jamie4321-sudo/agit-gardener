-- v16b: 기존 비밀번호 채우기 (한 번 실행에 크루 1명씩)
-- 실행할 때마다 아직 안 채운 크루 1명을 처리해요. 아래 결과의 left 가 0 이 될 때까지 계속 실행하세요.
do $$
declare r record; i int; v text;
begin
  select id, pin_hash into r from ag_members where pin_plain is null order by sort limit 1;
  if not found then return; end if;
  for i in 0..9999 loop
    v := lpad(i::text, 4, '0');
    if r.pin_hash = extensions.crypt(v, r.pin_hash) then
      update ag_members set pin_plain = v where id = r.id;
      exit;
    end if;
  end loop;
end $$;

select count(*) as left from ag_members where pin_plain is null;

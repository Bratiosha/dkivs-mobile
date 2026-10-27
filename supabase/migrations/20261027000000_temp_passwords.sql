-- Pakvietimų kodus keičia laikini slaptažodžiai:
-- vadovas / admin sukuria darbuotoją (Edge Function create-employee),
-- darbuotojas prisijungia su laikinu slaptažodžiu ir privalo jį pasikeisti.

-- ---------------------------------------------------------------------------
-- Pakvietimų pašalinimas
-- ---------------------------------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_auth_user();
drop function if exists public.get_invitation(text);
drop function if exists public.find_valid_invitation(text);
drop table if exists public.invitations;

-- ---------------------------------------------------------------------------
-- Laikinas slaptažodis
-- ---------------------------------------------------------------------------

alter table public.employees
  add column must_change_password boolean not null default false;

-- Kai naudotojas pasikeičia slaptažodį (auth.updateUser), žyma nuimama.
-- Taip jos negalima nuimti nepakeitus slaptažodžio.
create function public.handle_password_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.employees
  set must_change_password = false
  where auth_user_id = new.id;
  return new;
end;
$$;

create trigger on_auth_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.handle_password_changed();

revoke execute on function public.handle_password_changed() from public, anon, authenticated;

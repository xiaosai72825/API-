-- RPC function for atomic credit deduction
create or replace function decrement_credits(user_id_arg uuid, amount int)
returns void
language plpgsql
security definer
as $$
declare
  current_credits int;
begin
  -- Lock the row for update
  select credits into current_credits
  from profiles
  where id = user_id_arg
  for update;

  if not found then
    raise exception 'User profile not found';
  end if;

  if current_credits < amount then
    raise exception 'Insufficient credits';
  end if;

  update profiles
  set credits = credits - amount
  where id = user_id_arg;
end;
$$;

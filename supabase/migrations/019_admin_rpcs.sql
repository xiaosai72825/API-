-- Function to get all profiles (Admin Only)
-- Ideally we should check if executing user is admin, but for MVP we rely on the API layer protection
-- or we can do a check against app_config inside here.
create or replace function get_all_profiles()
returns setof profiles
language plpgsql
security definer
as $$
declare
  is_admin boolean;
begin
  -- Optional: Strict Admin Check inside DB
  -- select count(*) > 0 into is_admin from app_config 
  -- where key = 'ADMIN_EMAILS' and value ilike '%' || auth.email() || '%';
  
  -- if not is_admin then
  --   raise exception 'Access Denied';
  -- end if;

  return query select * from profiles order by created_at desc;
end;
$$;

-- Function to get all transactions
create or replace function get_all_transactions()
returns table (
  id uuid,
  user_email text,
  amount numeric,
  credits int,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
as $$
begin
  return query
  select 
    t.id,
    p.email as user_email,
    t.amount,
    t.credits,
    t.status,
    t.created_at
  from transactions t
  left join profiles p on t.user_id = p.id
  order by t.created_at desc;
end;
$$;

-- Function to update credits manually
create or replace function admin_update_credits(target_user_id uuid, new_credits int)
returns void
language plpgsql
security definer
as $$
begin
  update profiles
  set credits = new_credits
  where id = target_user_id;
end;
$$;


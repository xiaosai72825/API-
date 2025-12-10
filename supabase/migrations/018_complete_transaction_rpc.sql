create or replace function complete_transaction(transaction_id_arg uuid, user_id_arg uuid)
returns json
language plpgsql
security definer
as $$
declare
  tx_credits int;
  tx_status text;
begin
  -- 1. Get transaction and lock
  select credits, status into tx_credits, tx_status
  from transactions
  where id = transaction_id_arg and user_id = user_id_arg
  for update;

  if not found then
    return json_build_object('error', 'Transaction not found');
  end if;

  if tx_status = 'completed' then
     return json_build_object('success', true, 'credits', tx_credits);
  end if;

  if tx_status != 'pending' then
     return json_build_object('error', 'Invalid transaction status: ' || tx_status);
  end if;

  -- 2. Update transaction
  update transactions
  set status = 'completed', updated_at = now()
  where id = transaction_id_arg;

  -- 3. Update profile credits
  update profiles
  set credits = credits + tx_credits
  where id = user_id_arg;

  return json_build_object('success', true, 'credits', tx_credits);
end;
$$;


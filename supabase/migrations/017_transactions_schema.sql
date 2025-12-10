create table if not exists transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) not null,
  amount numeric not null,
  currency text default 'usd',
  credits int not null,
  status text default 'pending', -- pending, completed, failed
  provider text default 'stripe',
  external_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS
alter table transactions enable row level security;

create policy "Users can view their own transactions"
  on transactions for select
  using (auth.uid() = user_id);

-- Only service role can insert/update transactions usually, 
-- but for the checkout flow initiated by user, we might insert 'pending' via server action.
-- So we keep it strict: only service role or backend should manage this via API.


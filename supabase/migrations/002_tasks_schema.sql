-- Tasks table
create table tasks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) not null,
  type text not null, -- 'text-to-image', 'image-to-video'
  status text not null default 'pending', -- 'pending', 'processing', 'completed', 'failed'
  prompt text,
  input_params jsonb,
  result_url text,
  cost integer not null default 1,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- RLS
alter table tasks enable row level security;
create policy "Users can view own tasks" on tasks for select using (auth.uid() = user_id);
create policy "Users can insert own tasks" on tasks for insert with check (auth.uid() = user_id);


create table app_config (
  key text primary key,
  value text not null,
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Insert default empty keys
insert into app_config (key, value) values 
('RUNNINGHUB_API_KEY', ''),
('RUNNINGHUB_APP_ID', '');

-- RLS: Only allow reading, but secure it later via logic
alter table app_config enable row level security;
create policy "Allow all read" on app_config for select using (true);
create policy "Allow all update" on app_config for update using (true); -- MVP shortcut, real apps need role checks


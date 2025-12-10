-- Replace RUNNINGHUB_API_KEY with the new provided key (400c...ce474)
insert into app_config (key, value) values
('RUNNINGHUB_API_KEY', '400c599fdf944f918628b466c84ce474')
on conflict (key) do update set value = excluded.value, updated_at = timezone('utc'::text, now());


-- Update admin emails to the new address
insert into app_config (key, value) values
('ADMIN_EMAILS', 'fb07282535@gmail.com')
on conflict (key) do update set value = excluded.value, updated_at = timezone('utc'::text, now());



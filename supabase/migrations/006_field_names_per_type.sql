-- Add per-type field name configs (text-to-image uses prompt, image-to-video uses url)
insert into app_config (key, value) values
('RUNNINGHUB_FIELD_NAME_TEXT_TO_IMAGE', 'prompt'),
('RUNNINGHUB_FIELD_NAME_IMAGE_TO_VIDEO', 'url')
on conflict (key) do update set value = excluded.value, updated_at = timezone('utc'::text, now());


-- Seed RunningHub config with provided credentials and node mappings
-- webappId: 1996832996919428610
-- apiKey : 70c5330dce8d4218a71974ac7673559f

insert into app_config (key, value) values
('RUNNINGHUB_API_KEY', '70c5330dce8d4218a71974ac7673559f'),
('RUNNINGHUB_APP_ID', '1996832996919428610'),
('RUNNINGHUB_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('RUNNINGHUB_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
-- Text-to-Image: prompt node
('RUNNINGHUB_NODE_ID_TEXT_TO_IMAGE', '1'),
-- Image-to-Video: url node (per doc screenshot)
('RUNNINGHUB_NODE_ID_IMAGE_TO_VIDEO', '12'),
('RUNNINGHUB_FIELD_NAME_PROMPT', 'prompt'),
('RUNNINGHUB_WEBHOOK_URL', '')
on conflict (key) do update set value = excluded.value, updated_at = timezone('utc'::text, now());


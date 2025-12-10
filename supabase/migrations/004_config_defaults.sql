-- Additional defaults for RunningHub integration and admin access
insert into app_config (key, value) values
('ADMIN_EMAILS', 'zhousai@combrain.ai'),
('RUNNINGHUB_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('RUNNINGHUB_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('RUNNINGHUB_NODE_ID_TEXT_TO_IMAGE', '122'),
('RUNNINGHUB_NODE_ID_IMAGE_TO_VIDEO', '122'),
('RUNNINGHUB_FIELD_NAME_PROMPT', 'prompt'),
('RUNNINGHUB_WEBHOOK_URL', '')
on conflict (key) do nothing;


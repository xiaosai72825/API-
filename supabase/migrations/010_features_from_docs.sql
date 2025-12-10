-- Seed three feature slots (all using RunningHub ai-app run/outputs endpoints by default)
-- Adjust AppID/APIKey/node/field per your provided docs and set them in Admin UI.
insert into app_config (key, value) values
('FEATURE_1_LABEL', '文生图 (Feature1)'),
('FEATURE_1_APP_ID', ''),
('FEATURE_1_API_KEY', ''),
('FEATURE_1_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('FEATURE_1_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('FEATURE_1_NODE_ID', '1'),
('FEATURE_1_FIELD_NAME', 'prompt'),

('FEATURE_2_LABEL', '图生视频 (Feature2)'),
('FEATURE_2_APP_ID', ''),
('FEATURE_2_API_KEY', ''),
('FEATURE_2_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('FEATURE_2_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('FEATURE_2_NODE_ID', '12'),
('FEATURE_2_FIELD_NAME', 'url'),

('FEATURE_3_LABEL', '产品图/其他 (Feature3)'),
('FEATURE_3_APP_ID', ''),
('FEATURE_3_API_KEY', ''),
('FEATURE_3_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('FEATURE_3_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('FEATURE_3_NODE_ID', '1'),
('FEATURE_3_FIELD_NAME', 'prompt')
on conflict (key) do nothing;



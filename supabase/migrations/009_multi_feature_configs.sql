-- Seed placeholders for three feature slots: TEXT_TO_IMAGE, IMAGE_TO_VIDEO, PRODUCT_ENHANCER
insert into app_config (key, value) values
('FEATURE_TEXT_TO_IMAGE_APP_ID', ''),
('FEATURE_TEXT_TO_IMAGE_API_KEY', ''),
('FEATURE_TEXT_TO_IMAGE_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('FEATURE_TEXT_TO_IMAGE_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('FEATURE_TEXT_TO_IMAGE_NODE_ID', '122'),
('FEATURE_TEXT_TO_IMAGE_FIELD_NAME', 'prompt'),

('FEATURE_IMAGE_TO_VIDEO_APP_ID', ''),
('FEATURE_IMAGE_TO_VIDEO_API_KEY', ''),
('FEATURE_IMAGE_TO_VIDEO_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('FEATURE_IMAGE_TO_VIDEO_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('FEATURE_IMAGE_TO_VIDEO_NODE_ID', '122'),
('FEATURE_IMAGE_TO_VIDEO_FIELD_NAME', 'url'),

('FEATURE_PRODUCT_APP_ID', ''),
('FEATURE_PRODUCT_API_KEY', ''),
('FEATURE_PRODUCT_SUBMIT_URL', 'https://www.runninghub.cn/task/openapi/ai-app/run'),
('FEATURE_PRODUCT_POLL_URL', 'https://www.runninghub.cn/task/openapi/outputs'),
('FEATURE_PRODUCT_NODE_ID', '122'),
('FEATURE_PRODUCT_FIELD_NAME', 'prompt')
on conflict (key) do nothing;



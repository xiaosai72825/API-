alter table tasks
  add column if not exists tti_images jsonb,
  add column if not exists tti_aspect_ratio text,
  add column if not exists tti_seed text,
  add column if not exists itv_images jsonb,
  add column if not exists itv_duration integer,
  add column if not exists itv_aspect_ratio text,
  add column if not exists itv_hd boolean,
  add column if not exists itv_watermark boolean,
  add column if not exists itv_notify_hook text;


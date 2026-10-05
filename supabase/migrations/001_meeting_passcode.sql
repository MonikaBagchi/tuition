-- Run once in the Supabase SQL Editor (existing projects only; schema.sql already includes it).
alter table batches add column if not exists meeting_passcode text;

-- Ye migration hai purane database ko update karne ke liye (naya appointment slot feature)
-- Agar pehle se schema.sql chala chuke ho, toh isko run karo instead of poora schema dobara

ALTER TABLE doctors ADD COLUMN IF NOT EXISTS work_start TIME DEFAULT '09:00';
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS work_end TIME DEFAULT '17:00';
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS slot_duration_minutes INTEGER DEFAULT 15;
ALTER TABLE queue_entries ADD COLUMN IF NOT EXISTS slot_time TIME;

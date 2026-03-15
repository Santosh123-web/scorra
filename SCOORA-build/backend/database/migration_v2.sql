-- Run this migration to add new fields needed for the updated features
-- Add phone field to users table if not exists
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);

-- Add date_of_birth to users table if not exists
ALTER TABLE users ADD COLUMN IF NOT EXISTS date_of_birth DATE;

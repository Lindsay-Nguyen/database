-- Migration script to add password column to existing student table
-- Run this if you already have a student table without the password column

-- Add password column (if it doesn't exist)
ALTER TABLE student 
ADD COLUMN IF NOT EXISTS password VARCHAR(255);

-- Make password required for new records (optional - uncomment if you want to enforce it)
-- ALTER TABLE student ALTER COLUMN password SET NOT NULL;

-- Note: If you have existing students without passwords, you'll need to either:
-- 1. Set a default password for them, or
-- 2. Delete existing records and have them sign up again with passwords














-- Migration script to update enrollment table
-- Remove status column and add credits column
-- Run this SQL script in your PostgreSQL database (homework4)

-- Remove status column (if it exists)
ALTER TABLE enrollment DROP COLUMN IF EXISTS status;

-- Add credits column (if it doesn't exist)
ALTER TABLE enrollment ADD COLUMN IF NOT EXISTS credits INTEGER;

-- Optional: Update existing enrollments with credits from course table
-- UPDATE enrollment e
-- SET credits = c.credits
-- FROM course c
-- WHERE e.courseid = c.courseid AND e.credits IS NULL;














-- Quick fix for amount_due table
-- Run this in psql connected to the SAME database your app uses (check .env.local)

-- Option 1: Drop and recreate (ONLY if you don't need existing data)
-- Uncomment these lines if you want to start fresh:

-- DROP TABLE IF EXISTS amount_due;
-- 
-- CREATE TABLE amount_due (
--   dueid SERIAL PRIMARY KEY,
--   studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
--   total_due NUMERIC(10,2) NOT NULL,
--   status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
-- );

-- Option 2: Add status column (SAFE - preserves existing data)
-- Use this if you need to keep existing data:

ALTER TABLE amount_due
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';

ALTER TABLE amount_due
ALTER COLUMN status SET NOT NULL;

-- Verify the table structure
\d amount_due;

-- You should see:
-- dueid
-- studentid
-- total_due
-- status



-- QUICK FIX: Add status column to amount_due table
-- Run this in psql connected to the SAME database your app uses (check .env.local)

-- IMPORTANT: Make sure you're connected to the correct database!
-- Check your .env.local file for DATABASE_URL or PGDATABASE

ALTER TABLE amount_due
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';

-- Verify it was added
\d amount_due;

-- You should see 'status' in the column list
-- If you don't see it, you're in the WRONG database!



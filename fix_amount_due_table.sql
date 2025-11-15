-- Fix amount_due table structure
-- Run this SQL script in your PostgreSQL database (the same one your app uses)

-- Option 1: Drop and recreate (ONLY if you don't need existing data)
-- Uncomment the lines below if you want to start fresh:

-- DROP TABLE IF EXISTS amount_due CASCADE;

-- CREATE TABLE amount_due (
--   dueid SERIAL PRIMARY KEY,
--   studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
--   total_due NUMERIC(10,2) NOT NULL,
--   status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
-- );

-- Option 2: Add status column (SAFE - preserves existing data)
-- Use this if you need to keep existing data:

-- Check if status column exists, if not add it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'amount_due' 
        AND column_name = 'status'
    ) THEN
        ALTER TABLE amount_due
        ADD COLUMN status VARCHAR(20) DEFAULT 'unpaid';
        
        -- Update existing rows: set status based on total_due
        UPDATE amount_due
        SET status = CASE 
            WHEN total_due > 0 THEN 'unpaid'
            ELSE 'paid'
        END
        WHERE status IS NULL;
        
        -- Make status NOT NULL after setting defaults
        ALTER TABLE amount_due
        ALTER COLUMN status SET NOT NULL;
        
        RAISE NOTICE 'Status column added to amount_due table';
    ELSE
        RAISE NOTICE 'Status column already exists in amount_due table';
    END IF;
END $$;

-- Ensure dueid exists (add if missing)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'amount_due' 
        AND column_name = 'dueid'
    ) THEN
        ALTER TABLE amount_due
        ADD COLUMN dueid SERIAL PRIMARY KEY;
        
        RAISE NOTICE 'dueid column added to amount_due table';
    ELSE
        RAISE NOTICE 'dueid column already exists in amount_due table';
    END IF;
END $$;

-- Verify the table structure
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'amount_due'
ORDER BY ordinal_position;



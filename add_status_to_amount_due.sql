-- Add status column to amount_due table if it doesn't exist
-- Run this SQL script in your PostgreSQL database

-- Check if status column exists, if not, add it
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
        
        -- Update existing rows to have 'unpaid' status if total_due > 0, 'paid' if total_due = 0
        UPDATE amount_due
        SET status = CASE 
            WHEN total_due > 0 THEN 'unpaid'
            ELSE 'paid'
        END
        WHERE status IS NULL;
        
        RAISE NOTICE 'Status column added to amount_due table';
    ELSE
        RAISE NOTICE 'Status column already exists in amount_due table';
    END IF;
END $$;

-- Verify the column was added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'amount_due'
ORDER BY ordinal_position;



-- Fix amount_due.status column
-- Run this in psql connected to the EXACT database your app uses (check .env.local)

-- Step 1: Check if status column exists
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_name = 'amount_due' 
            AND column_name = 'status'
        ) 
        THEN 'Status column EXISTS - no action needed'
        ELSE 'Status column MISSING - will add it now'
    END as status_check;

-- Step 2: Add status column if it doesn't exist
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
        
        -- Update existing rows
        UPDATE amount_due
        SET status = CASE 
            WHEN total_due > 0 THEN 'unpaid'
            ELSE 'paid'
        END
        WHERE status IS NULL;
        
        RAISE NOTICE '✅ Status column added successfully!';
    ELSE
        RAISE NOTICE '✅ Status column already exists - no changes needed';
    END IF;
END $$;

-- Step 3: Verify the table structure
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns
WHERE table_name = 'amount_due'
ORDER BY ordinal_position;

-- Step 4: Show current status values
SELECT 
    COUNT(*) as total_rows,
    COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
    COUNT(CASE WHEN status = 'unpaid' THEN 1 END) as unpaid_count,
    COUNT(CASE WHEN status IS NULL THEN 1 END) as null_status_count
FROM amount_due;



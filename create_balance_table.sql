-- Create balance table for students
-- Run this SQL script in your PostgreSQL database (homework4)

-- Balance table to track student account balances
CREATE TABLE IF NOT EXISTS balance (
    balanceid SERIAL PRIMARY KEY,
    studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL DEFAULT 40000.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(studentid)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_balance_studentid ON balance(studentid);

-- Initialize balance for existing students (if any)
-- This will set balance to $40,000 for students who don't have a balance record yet
INSERT INTO balance (studentid, amount)
SELECT studentid, 40000.00
FROM student
WHERE studentid NOT IN (SELECT studentid FROM balance)
ON CONFLICT (studentid) DO NOTHING;














-- Create student table for storing student information
-- Run this SQL script in your PostgreSQL database (homework4)

CREATE TABLE IF NOT EXISTS student (
    studentid VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100),
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create an index on studentid for faster lookups
CREATE INDEX IF NOT EXISTS idx_student_studentid ON student(studentid);

-- Optional: Insert some sample data (you can remove this if you don't want sample data)
-- INSERT INTO student (studentid, name, email) VALUES
-- ('STU001', 'John Doe', 'john.doe@example.com'),
-- ('STU002', 'Jane Smith', 'jane.smith@example.com');


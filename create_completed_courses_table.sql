-- Create completed_courses table to track which courses students have completed
-- Run this SQL script in your PostgreSQL database (homework4)

-- Completed courses table
CREATE TABLE IF NOT EXISTS completed_courses (
    completedid SERIAL PRIMARY KEY,
    studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
    courseid VARCHAR(50) NOT NULL,
    completed_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(studentid, courseid)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_completed_courses_studentid ON completed_courses(studentid);
CREATE INDEX IF NOT EXISTS idx_completed_courses_courseid ON completed_courses(courseid);














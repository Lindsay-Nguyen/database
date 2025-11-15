-- Create enrollment and payment tables
-- Run this SQL script in your PostgreSQL database (homework4)

-- Enrollment table to track which courses students are enrolled in
CREATE TABLE IF NOT EXISTS enrollment (
    enrollmentid SERIAL PRIMARY KEY,
    studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
    courseid VARCHAR(50) NOT NULL,
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    credits INTEGER,
    UNIQUE(studentid, courseid)
);

-- Payment table to track student payments
CREATE TABLE IF NOT EXISTS payment (
    paymentid SERIAL PRIMARY KEY,
    studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    due_date DATE NOT NULL,
    paid_date DATE,
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'paid', 'overdue'
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_enrollment_studentid ON enrollment(studentid);
CREATE INDEX IF NOT EXISTS idx_enrollment_courseid ON enrollment(courseid);
CREATE INDEX IF NOT EXISTS idx_payment_studentid ON payment(studentid);
CREATE INDEX IF NOT EXISTS idx_payment_status ON payment(status);


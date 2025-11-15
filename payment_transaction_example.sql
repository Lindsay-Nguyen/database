-- Example transaction SQL code for payment processing
-- This shows the transaction pattern for enrollment and payment updates
-- Note: Adapted to match the actual schema (balance table, not payment.balance column)

BEGIN;

    -- Example: Insert enrollment (if needed during payment)
    -- INSERT INTO enrollment (studentid, courseid, credits)
    -- VALUES ('STU001', 'CS101', 3);

    -- Update balance table (deduct payment amount)
    UPDATE balance
    SET amount = amount - 1050.00,
        updated_at = CURRENT_TIMESTAMP
    WHERE studentid = 'STU001';

    -- Update payment records to 'paid' status
    UPDATE payment
    SET status = 'paid',
        paid_date = CURRENT_DATE
    WHERE studentid = 'STU001' 
      AND status IN ('pending', 'overdue');

    -- Check if balance is sufficient (this would be done in application code)
    -- If balance becomes negative, we could rollback here

EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE NOTICE 'Transaction failed, changes rolled back. Error: %', SQLERRM;

COMMIT;

-- Note: The above uses PL/pgSQL syntax which requires a function or DO block
-- In the application code (Node.js), we handle transactions using:
-- BEGIN -> client.query('BEGIN')
-- COMMIT -> client.query('COMMIT')
-- ROLLBACK -> client.query('ROLLBACK')
-- Error handling -> try/catch with ROLLBACK














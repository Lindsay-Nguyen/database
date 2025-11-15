-- ✅ PART 1 — FIX DATABASE TRIGGER (Final Correct Version)
-- This trigger updates amount_due.total_due every time a course is added or dropped.

-- ① Create the recalculation function
CREATE OR REPLACE FUNCTION recalc_amount_due()
RETURNS TRIGGER AS $$
DECLARE
    sid VARCHAR(50);
    new_total NUMERIC(10,2);
BEGIN
    -- find which student was affected
    sid := COALESCE(NEW.studentid, OLD.studentid);

    -- compute sum of all current enrollments
    SELECT COALESCE(SUM(credits) * 250, 0)
    INTO new_total
    FROM enrollment
    WHERE studentid = sid;

    -- write into amount_due
    INSERT INTO amount_due (studentid, total_due)
    VALUES (sid, new_total)
    ON CONFLICT (studentid)
    DO UPDATE SET total_due = EXCLUDED.total_due;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ② Drop old triggers
DROP TRIGGER IF EXISTS update_amount_due_after_insert ON enrollment;
DROP TRIGGER IF EXISTS update_amount_due_after_delete ON enrollment;

-- ③ Recreate triggers
CREATE TRIGGER update_amount_due_after_insert
AFTER INSERT ON enrollment
FOR EACH ROW
EXECUTE FUNCTION recalc_amount_due();

CREATE TRIGGER update_amount_due_after_delete
AFTER DELETE ON enrollment
FOR EACH ROW
EXECUTE FUNCTION recalc_amount_due();

-- ✅ PART 4 — BALANCE CHECK DURING PAYMENT (Optional Enhancement)
-- If balance < total_due → block transaction
-- If balance ≥ total_due → reduce balance and reset total_due

CREATE OR REPLACE FUNCTION process_payment()
RETURNS TRIGGER AS $$
DECLARE
    owed NUMERIC(10,2);
    bal NUMERIC(10,2);
BEGIN
    SELECT total_due INTO owed FROM amount_due WHERE studentid = NEW.studentid;
    SELECT amount INTO bal FROM balance WHERE studentid = NEW.studentid;

    IF bal < owed THEN
        RAISE EXCEPTION 'Balance not enough to complete payment';
    END IF;

    -- deduct amount
    UPDATE balance SET amount = bal - owed WHERE studentid = NEW.studentid;

    -- reset amount_due
    UPDATE amount_due SET total_due = 0 WHERE studentid = NEW.studentid;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;




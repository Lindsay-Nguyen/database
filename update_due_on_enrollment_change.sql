-- Trigger-based recalculation of amount_due when enrollment data changes.
-- This script is idempotent and safe to run multiple times.

-- ============================================
-- 0) Safety constraints (run once)
-- ============================================
ALTER TABLE amount_due
  ADD CONSTRAINT IF NOT EXISTS uq_amountdue_student UNIQUE (studentid);

ALTER TABLE amount_due
  ADD CONSTRAINT IF NOT EXISTS chk_amountdue_status_valid
  CHECK (status IN ('paid', 'unpaid'));

ALTER TABLE amount_due
  ADD CONSTRAINT IF NOT EXISTS chk_amountdue_total_nonnegative
  CHECK (total_due >= 0);

-- ============================================
-- 1) Helper function: recalc for one student
-- ============================================
CREATE OR REPLACE FUNCTION recalc_amount_due(p_studentid TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_credits NUMERIC := 0;
  v_tuition NUMERIC := 0;
BEGIN
  SELECT COALESCE(SUM(COALESCE(e.credits, 3)), 0)
    INTO v_credits
  FROM enrollment e
  WHERE e.studentid = p_studentid
    AND e.status = 'enrolled';

  v_tuition := v_credits * 250;

  INSERT INTO amount_due (studentid, total_due, status, updated_at)
  VALUES (
    p_studentid,
    v_tuition,
    CASE WHEN v_tuition > 0 THEN 'unpaid' ELSE 'paid' END,
    CURRENT_TIMESTAMP
  )
  ON CONFLICT (studentid)
  DO UPDATE SET
    total_due = EXCLUDED.total_due,
    status = EXCLUDED.status,
    updated_at = CURRENT_TIMESTAMP;
END;
$$;

-- ============================================
-- 2) Trigger function: identify student + recalc
-- ============================================
CREATE OR REPLACE FUNCTION trg_enrollment_recalc_amount_due()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_student TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_student := OLD.studentid;
  ELSE
    v_student := NEW.studentid;
  END IF;

  PERFORM recalc_amount_due(v_student);

  RETURN NULL;
END;
$$;

-- ============================================
-- 3) Triggers on enrollment table
-- ============================================
DROP TRIGGER IF EXISTS trg_enroll_recalc_ins ON enrollment;
CREATE TRIGGER trg_enroll_recalc_ins
AFTER INSERT ON enrollment
FOR EACH ROW
EXECUTE FUNCTION trg_enrollment_recalc_amount_due();

DROP TRIGGER IF EXISTS trg_enroll_recalc_upd ON enrollment;
CREATE TRIGGER trg_enroll_recalc_upd
AFTER UPDATE OF credits, status, studentid, courseid ON enrollment
FOR EACH ROW
EXECUTE FUNCTION trg_enrollment_recalc_amount_due();

DROP TRIGGER IF EXISTS trg_enroll_recalc_del ON enrollment;
CREATE TRIGGER trg_enroll_recalc_del
AFTER DELETE ON enrollment
FOR EACH ROW
EXECUTE FUNCTION trg_enrollment_recalc_amount_due();
-- Creates trigger function to keep amount_due in sync with enrollment changes
-- Run this script against your Postgres database AFTER the amount_due table exists.

CREATE OR REPLACE FUNCTION update_due_on_enrollment_change()
RETURNS TRIGGER AS $$
DECLARE
  credit_value NUMERIC := COALESCE(CASE WHEN TG_OP = 'INSERT' THEN NEW.credits ELSE OLD.credits END, 3);
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO amount_due (studentid, total_due, status)
    VALUES (NEW.studentid, credit_value * 250, 'unpaid')
    ON CONFLICT (studentid)
    DO UPDATE
      SET total_due = amount_due.total_due + (credit_value * 250),
          status = CASE WHEN amount_due.total_due + (credit_value * 250) > 0 THEN 'unpaid' ELSE 'paid' END;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO amount_due (studentid, total_due, status)
    VALUES (OLD.studentid, GREATEST(0, -credit_value * 250), 'unpaid')
    ON CONFLICT (studentid)
    DO UPDATE
      SET total_due = GREATEST(amount_due.total_due - (credit_value * 250), 0),
          status = CASE WHEN GREATEST(amount_due.total_due - (credit_value * 250), 0) > 0 THEN 'unpaid' ELSE 'paid' END;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_due_on_enrollment ON enrollment;

CREATE TRIGGER trg_update_due_on_enrollment
AFTER INSERT OR DELETE ON enrollment
FOR EACH ROW
EXECUTE FUNCTION update_due_on_enrollment_change();


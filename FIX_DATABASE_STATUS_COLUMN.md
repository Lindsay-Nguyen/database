# Fix amount_due.status Column - Step by Step Guide

## ⚠️ CRITICAL: You Must Fix the CORRECT Database

Your app connects to ONE specific database. You must add the `status` column to **that exact database**, not a different one.

---

## ✅ STEP 1: Find the Real Database Your App Is Using

### Open `.env.local` in your project root

Look for one of these patterns:

**Pattern 1: DATABASE_URL**
```
DATABASE_URL=postgres://USERNAME:PASSWORD@HOST:5432/DATABASE_NAME
```

**Pattern 2: Individual variables**
```
PGHOST=localhost
PGUSER=postgres
PGPASSWORD=1234
PGDATABASE=enrollnowdb
PGPORT=5432
```

### Example:
```
DATABASE_URL=postgres://postgres:1234@localhost:5432/enrollnowdb
```

**⚠️ THIS is the ONLY database your app talks to. You must alter THIS database.**

---

## ✅ STEP 2: Connect to That Exact Database in psql

### Option A: Using DATABASE_URL

```bash
# Copy the DATABASE_URL from .env.local and use it directly:
psql postgres://postgres:1234@localhost:5432/enrollnowdb
```

### Option B: Using Individual Variables

```bash
psql -h localhost -U postgres -d enrollnowdb
# Enter password when prompted
```

### Option C: If you have the connection string in .env.local

```bash
# Read the DATABASE_URL and connect
source .env.local  # (if using bash)
psql $DATABASE_URL
```

---

## ✅ STEP 3: Verify Current Table Structure

Once connected, run:

```sql
\d amount_due;
```

**If you see NO `status` column**, proceed to Step 4.

**If you see `status` column already exists**, you're in the WRONG database. Go back to Step 1 and check your `.env.local` again.

---

## ✅ STEP 4: Add the Status Column (THIS WILL 100% FIX IT)

Run this SQL **inside that same database**:

```sql
ALTER TABLE amount_due
ADD COLUMN status VARCHAR(20) DEFAULT 'unpaid';
```

Then verify:

```sql
\d amount_due;
```

**You should now see:**
```
Column     | Type                        | Nullable | Default
-----------+-----------------------------+----------+---------
dueid      | integer                     | not null | nextval(...)
studentid  | character varying(50)      |          |
total_due  | numeric(10,2)               | not null |
status     | character varying(20)      |          | 'unpaid'  ← THIS MUST EXIST
```

---

## ✅ STEP 5: Update Existing Rows (Optional but Recommended)

If you have existing rows, update them:

```sql
UPDATE amount_due
SET status = CASE 
    WHEN total_due > 0 THEN 'unpaid'
    ELSE 'paid'
END
WHERE status IS NULL;
```

---

## 🚨 IF YOU GET "column already exists" ERROR

This means:
- ❌ You are still connected to the WRONG database
- ✅ Double check your `.env.local` again
- ✅ Make sure you're using the exact connection string from `.env.local`

---

## 🧠 Why You See This Error On Screen

Your backend code does:
```sql
SELECT total_due, status FROM amount_due ...
```

Because `status` does not exist in the real DB → your API fails → frontend shows:
- ❌ "Failed to fetch student information"
- ❌ "column 'status' does not exist"

**Once you add the column to the right DB → both errors disappear.**

---

## 📌 BONUS: Cleanest Fix (If You Don't Care About Existing Data)

If you don't need existing `amount_due` data, you can recreate the table:

```sql
DROP TABLE amount_due;

CREATE TABLE amount_due (
  dueid SERIAL PRIMARY KEY,
  studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
  total_due NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
);
```

Then verify:

```sql
\d amount_due;
```

---

## 🚀 After This You Will See:

✅ NO MORE "status does not exist" error  
✅ Payment Summary loads normally  
✅ Account information loads normally  
✅ Payment flow works correctly  

---

## 🔍 Quick Verification Script

Run this in psql to verify everything is correct:

```sql
-- Check if status column exists
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'amount_due' AND column_name = 'status';

-- Should return 1 row with status column info
```

If it returns 0 rows, the column doesn't exist and you need to add it.



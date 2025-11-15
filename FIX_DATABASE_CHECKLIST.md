# ✅ Fix amount_due.status Column - Quick Checklist

## 🎯 The Problem

Your app is trying to use `amount_due.status` but the column doesn't exist in the database your app is actually using.

---

## ✅ STEP 1: Find Your Database Connection

**Open `.env.local` in your project root**

Look for:
- `DATABASE_URL=postgres://...` OR
- `PGDATABASE=...` (along with PGHOST, PGUSER, etc.)

**Example:**
```
DATABASE_URL=postgres://postgres:1234@localhost:5432/enrollnowdb
```

**⚠️ THIS is the database you must fix!**

---

## ✅ STEP 2: Connect to That Database

### If you have DATABASE_URL:
```bash
psql "postgres://postgres:1234@localhost:5432/enrollnowdb"
```

### If you have separate variables:
```bash
psql -h localhost -U postgres -d enrollnowdb
```

---

## ✅ STEP 3: Check Current Table

```sql
\d amount_due;
```

**If you DON'T see `status` column** → Continue to Step 4  
**If you DO see `status` column** → You're in the WRONG database! Go back to Step 1.

---

## ✅ STEP 4: Add the Status Column

```sql
ALTER TABLE amount_due
ADD COLUMN status VARCHAR(20) DEFAULT 'unpaid';
```

---

## ✅ STEP 5: Verify It Worked

```sql
\d amount_due;
```

**You should now see:**
```
Column     | Type                        | Default
-----------+-----------------------------+----------
dueid      | integer                     | ...
studentid  | character varying(50)      | 
total_due  | numeric(10,2)              | 
status     | character varying(20)      | 'unpaid'  ← MUST BE HERE
```

---

## ✅ STEP 6: Update Existing Rows (Optional)

```sql
UPDATE amount_due
SET status = CASE 
    WHEN total_due > 0 THEN 'unpaid'
    ELSE 'paid'
END
WHERE status IS NULL;
```

---

## 🚀 After This:

✅ No more "column status does not exist" error  
✅ Payment Summary loads normally  
✅ Account information loads normally  
✅ Payment works correctly  

---

## 🚨 Still Getting Errors?

1. **"column already exists"** → You're in the WRONG database. Check `.env.local` again.
2. **"Failed to fetch student information"** → This will disappear once `status` column exists.
3. **Can't connect to database** → Check your `.env.local` credentials.

---

## 📋 Quick SQL Script

Run this entire block in psql:

```sql
-- Add status column
ALTER TABLE amount_due
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';

-- Update existing rows
UPDATE amount_due
SET status = CASE 
    WHEN total_due > 0 THEN 'unpaid'
    ELSE 'paid'
END
WHERE status IS NULL;

-- Verify
\d amount_due;
```



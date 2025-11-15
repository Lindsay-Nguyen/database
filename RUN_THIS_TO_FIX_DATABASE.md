# 🚨 RUN THIS TO FIX YOUR DATABASE

## Quick Fix (Copy & Paste These Commands)

### Step 1: Find Your Database Connection

Open `.env.local` in your project root and look for:

```
DATABASE_URL=postgres://user:password@host:5432/dbname
```

OR

```
PGDATABASE=dbname
PGHOST=localhost
PGUSER=postgres
PGPASSWORD=yourpassword
```

### Step 2: Connect to That Database

**If you have DATABASE_URL:**
```bash
psql "postgres://user:password@host:5432/dbname"
```

**If you have separate variables:**
```bash
psql -h localhost -U postgres -d dbname
```

### Step 3: Run This SQL

```sql
ALTER TABLE amount_due
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';
```

### Step 4: Verify It Worked

```sql
\d amount_due;
```

**You should see:**
```
Column     | Type                        | Default
-----------+-----------------------------+---------
dueid      | integer                     | ...
studentid  | character varying(50)      | 
total_due  | numeric(10,2)              | 
status     | character varying(20)      | 'unpaid'  ← MUST BE HERE
```

### Step 5: Update Existing Rows (Optional)

```sql
UPDATE amount_due
SET status = CASE 
    WHEN total_due > 0 THEN 'unpaid'
    ELSE 'paid'
END
WHERE status IS NULL;
```

## ✅ After This

1. Refresh your browser
2. The error "Failed to fetch student information" should disappear
3. Payment flow should work correctly

## 🚨 If You Get "column already exists"

You're connected to the WRONG database. Check your `.env.local` file again and make sure you're using the exact connection string from there.



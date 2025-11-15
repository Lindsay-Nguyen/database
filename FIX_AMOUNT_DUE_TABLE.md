# Fix amount_due Table - Quick Guide

## Step 1: Connect to Your Database

Make sure you're connected to the **SAME database** your app uses. Check your `.env.local` file for:

```
PGHOST=...
PGUSER=...
PGPASSWORD=...
PGDATABASE=...
PGPORT=...
```

Connect using psql:
```bash
psql -h $PGHOST -U $PGUSER -d $PGDATABASE
```

Or using connection string:
```bash
psql postgres://username:password@localhost:5432/yourdbname
```

## Step 2: Run the SQL Fix

### Option A: Drop and Recreate (if you don't need existing data)

```sql
-- Remove old table (only if you don't need its data)
DROP TABLE IF EXISTS amount_due;

-- Recreate with correct columns
CREATE TABLE amount_due (
  dueid SERIAL PRIMARY KEY,
  studentid VARCHAR(50) REFERENCES student(studentid) ON DELETE CASCADE,
  total_due NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'unpaid'
);
```

### Option B: Add Status Column (SAFE - preserves existing data)

```sql
ALTER TABLE amount_due
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';

ALTER TABLE amount_due
ALTER COLUMN status SET NOT NULL;
```

## Step 3: Verify the Table Structure

Run this command:
```sql
\d amount_due;
```

You should see:
- `dueid` (SERIAL PRIMARY KEY)
- `studentid` (VARCHAR)
- `total_due` (NUMERIC)
- `status` (VARCHAR) ← This must exist!

## Step 4: Update Existing Rows (if using Option B)

If you added the status column to existing data, update it:

```sql
UPDATE amount_due
SET status = CASE 
    WHEN total_due > 0 THEN 'unpaid'
    ELSE 'paid'
END
WHERE status IS NULL;
```

## How the Code Uses Status

### Backend (`/api/pay/route.ts`)

When payment succeeds:
```typescript
// Updates the latest unpaid row to status = 'paid'
// Keeps total_due unchanged for history
await client.query(
  `UPDATE amount_due
   SET status = 'paid'
   WHERE dueid = $1`,
  [latestDueId]
)
```

### Frontend (`app/account/page.tsx`)

After successful payment:
```typescript
// Reset UI to show $0.00 and "Paid in full"
setAmountDue({
  total: 0,        // Show $0.00 in UI
  status: "paid",  // Show "Paid in full"
})
```

## Result

- ✅ Database keeps `total_due` value for history
- ✅ Database marks that row as `status = 'paid'`
- ✅ UI shows `$0.00` + "Paid in full"

## Troubleshooting

### Error: "column status does not exist"
- You're connected to the wrong database
- Check your `.env.local` file and connect to that exact database
- Run `\l` in psql to list all databases and verify

### Error: "Failed to load account information"
- This usually means the `status` column is missing from a query
- After adding the `status` column, this error should disappear
- The query `SELECT total_due, status FROM amount_due` will work once the column exists



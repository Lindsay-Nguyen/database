# 🚨 URGENT: Fix amount_due.status Column

## The Problem

Your app is showing errors like:
- ❌ "column 'status' does not exist"
- ❌ "Failed to fetch student information"

**This happens because `amount_due.status` column doesn't exist in the database your app is using.**

---

## ⚡ Quick Fix (3 Steps)

### 1. Find Your Database

Open `.env.local` and find:
```
DATABASE_URL=postgres://user:pass@host:5432/dbname
```
OR
```
PGDATABASE=dbname
```

### 2. Connect to That Database

```bash
# If you have DATABASE_URL:
psql "postgres://user:pass@host:5432/dbname"

# If you have separate variables:
psql -h localhost -U postgres -d dbname
```

### 3. Run This SQL

```sql
ALTER TABLE amount_due
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';
```

### 4. Verify

```sql
\d amount_due;
```

You should see `status` in the column list.

---

## 📁 Files Created

1. **`QUICK_FIX.sql`** - Minimal SQL to add the column
2. **`fix_status_column.sql`** - Comprehensive script with checks
3. **`FIX_DATABASE_CHECKLIST.md`** - Step-by-step checklist
4. **`FIX_DATABASE_STATUS_COLUMN.md`** - Detailed guide

---

## ✅ After Running the Fix

- ✅ No more "status does not exist" errors
- ✅ Payment Summary loads
- ✅ Account page loads
- ✅ Payment flow works

---

## 🚨 Still Not Working?

If you get "column already exists":
- You're connected to the WRONG database
- Check your `.env.local` file again
- Make sure you're using the exact connection from `.env.local`



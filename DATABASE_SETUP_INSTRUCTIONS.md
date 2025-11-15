# Database Setup Instructions

## Step 1: Check Your Database Connection

Your app connects to the database using these environment variables (from `.env.local` or your environment):

- `PGHOST` - Database host
- `PGUSER` - Database user
- `PGPASSWORD` - Database password
- `PGDATABASE` - Database name
- `PGPORT` - Database port (default: 5432)

## Step 2: Connect to the Correct Database

Connect to your database using psql:

```bash
psql -h $PGHOST -U $PGUSER -d $PGDATABASE
```

Or if using a connection string:
```bash
psql postgres://username:password@localhost:5432/yourdbname
```

## Step 3: Check if status Column Exists

Run this command in psql:

```sql
\d amount_due;
```

You should see:
- `total_due | numeric`
- `status    | character varying` ← This should exist

If `status` is missing, proceed to Step 4.

## Step 4: Add the status Column

Run the SQL script `add_status_to_amount_due.sql`:

```bash
psql -h $PGHOST -U $PGUSER -d $PGDATABASE -f add_status_to_amount_due.sql
```

Or run this SQL directly in psql:

```sql
ALTER TABLE amount_due
ADD COLUMN status VARCHAR(20) DEFAULT 'unpaid';
```

**Note:** If you get `ERROR: column "status" already exists`, you're either:
1. Connected to the wrong database, OR
2. The column already exists

## Step 5: Verify the Column Was Added

Run this to verify:

```sql
\d amount_due;
```

You should now see the `status` column listed.

## Step 6: Update Existing Rows (Optional)

If you have existing rows in `amount_due`, update them:

```sql
UPDATE amount_due
SET status = CASE 
    WHEN total_due > 0 THEN 'unpaid'
    ELSE 'paid'
END
WHERE status IS NULL;
```

## Troubleshooting

### Error: "column status does not exist"
- Make sure you're connected to the correct database
- Check your `.env.local` file for the correct `PGDATABASE` value
- Run `\l` in psql to list all databases and verify you're in the right one

### Error: "Failed to fetch student information"
- This usually means the student row is missing from the `student` table
- Verify the student exists: `SELECT * FROM student WHERE studentid = 'YOUR_STUDENT_ID';`
- The app does NOT delete students, so if a student is missing, it was deleted manually or never created

### No Active Enrollments
- This is normal if you haven't enrolled in any courses yet
- Enroll in courses from the course catalog
- After enrollment, you should see courses in "My Enrolled Courses"



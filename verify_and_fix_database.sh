#!/bin/bash
# Script to verify database connection and fix amount_due.status column
# Run this from your project root directory

echo "🔍 Step 1: Checking for .env.local file..."
if [ ! -f ".env.local" ]; then
    echo "❌ ERROR: .env.local file not found!"
    echo "   Make sure you're running this from your project root directory."
    exit 1
fi

echo "✅ Found .env.local"

echo ""
echo "🔍 Step 2: Reading database connection from .env.local..."

# Try to read DATABASE_URL
if grep -q "DATABASE_URL" .env.local; then
    DATABASE_URL=$(grep "DATABASE_URL" .env.local | cut -d '=' -f2- | tr -d '"' | tr -d "'" | tr -d ' ')
    echo "✅ Found DATABASE_URL: ${DATABASE_URL:0:30}..."
    echo ""
    echo "📋 To connect to this database, run:"
    echo "   psql \"$DATABASE_URL\""
    echo ""
    echo "📋 Then run this SQL:"
    echo "   ALTER TABLE amount_due ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';"
    echo "   \\d amount_due;"
elif grep -q "PGDATABASE" .env.local; then
    PGHOST=$(grep "PGHOST" .env.local | cut -d '=' -f2 | tr -d ' ' || echo "localhost")
    PGUSER=$(grep "PGUSER" .env.local | cut -d '=' -f2 | tr -d ' ' || echo "postgres")
    PGDATABASE=$(grep "PGDATABASE" .env.local | cut -d '=' -f2 | tr -d ' ')
    PGPORT=$(grep "PGPORT" .env.local | cut -d '=' -f2 | tr -d ' ' || echo "5432")
    
    echo "✅ Found database connection:"
    echo "   Host: $PGHOST"
    echo "   User: $PGUSER"
    echo "   Database: $PGDATABASE"
    echo "   Port: $PGPORT"
    echo ""
    echo "📋 To connect to this database, run:"
    echo "   psql -h $PGHOST -U $PGUSER -d $PGDATABASE -p $PGPORT"
    echo ""
    echo "📋 Then run this SQL:"
    echo "   ALTER TABLE amount_due ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'unpaid';"
    echo "   \\d amount_due;"
else
    echo "❌ ERROR: Could not find DATABASE_URL or PGDATABASE in .env.local"
    echo "   Please check your .env.local file manually."
    exit 1
fi

echo ""
echo "🔍 Step 3: Verifying amount_due table structure..."
echo ""
echo "After connecting, verify the table has the status column:"
echo "   \\d amount_due;"
echo ""
echo "You should see a 'status' column. If not, run the ALTER TABLE command above."



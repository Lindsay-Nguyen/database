// Script to verify database connection and check if status column exists
// Run with: node verify_database_connection.js

import { pool } from './db.js';

async function verifyDatabase() {
  try {
    console.log('🔍 Checking database connection...');
    
    // Test connection
    const testResult = await pool.query('SELECT NOW() as current_time');
    console.log('✅ Database connection successful');
    console.log('   Current time:', testResult.rows[0].current_time);
    
    // Check if amount_due table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'amount_due'
      ) as table_exists
    `);
    
    if (!tableCheck.rows[0].table_exists) {
      console.log('❌ amount_due table does not exist!');
      return;
    }
    
    console.log('✅ amount_due table exists');
    
    // Check if status column exists
    const columnCheck = await pool.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_name = 'amount_due' 
      AND column_name = 'status'
    `);
    
    if (columnCheck.rows.length === 0) {
      console.log('❌ status column does NOT exist in amount_due table');
      console.log('');
      console.log('🔧 To fix this, run this SQL:');
      console.log('   ALTER TABLE amount_due');
      console.log('   ADD COLUMN status VARCHAR(20) DEFAULT \'unpaid\';');
      console.log('');
      console.log('📋 See RUN_THIS_TO_FIX_DATABASE.md for detailed instructions');
    } else {
      console.log('✅ status column exists');
      console.log('   Type:', columnCheck.rows[0].data_type);
      console.log('   Default:', columnCheck.rows[0].column_default);
    }
    
    // Show all columns in amount_due
    const allColumns = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'amount_due'
      ORDER BY ordinal_position
    `);
    
    console.log('');
    console.log('📊 Current amount_due table structure:');
    allColumns.rows.forEach(col => {
      console.log(`   - ${col.column_name} (${col.data_type})`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('');
    console.error('💡 Make sure:');
    console.error('   1. Your .env.local file has correct database credentials');
    console.error('   2. The database server is running');
    console.error('   3. You have network access to the database');
  } finally {
    await pool.end();
  }
}

verifyDatabase();



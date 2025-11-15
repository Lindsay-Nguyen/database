import { type NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

// Handle GET request to /api/balance?studentId=STU001
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")

    if (!studentId) {
      return NextResponse.json({ message: "Student ID is required" }, { status: 400 })
    }

    // Get or create balance for student
    let result = await pool.query(
      "SELECT studentid, amount, updated_at FROM balance WHERE studentid = $1",
      [studentId.toUpperCase().trim()]
    )

    // If no balance exists, create one with $40,000
    if (result.rows.length === 0) {
      const insertResult = await pool.query(
        "INSERT INTO balance (studentid, amount) VALUES ($1, $2) RETURNING studentid, amount, updated_at",
        [studentId.toUpperCase().trim(), 40000.00]
      )
      return NextResponse.json({
        studentId: insertResult.rows[0].studentid,
        balance: Number(insertResult.rows[0].amount),
        updatedAt: insertResult.rows[0].updated_at,
      })
    }

    return NextResponse.json({
      studentId: result.rows[0].studentid,
      balance: Number(result.rows[0].amount),
      updatedAt: result.rows[0].updated_at,
    })
  } catch (err) {
    console.error("❌ Error fetching balance:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    // Check if it's a table doesn't exist error
    let userMessage = "Failed to fetch balance"
    if (errorMessage.includes("does not exist") || errorMessage.includes("relation") || errorMessage.includes("balance")) {
      userMessage = "Balance table does not exist. Please run create_balance_table.sql in your database."
    }
    
    return NextResponse.json(
      {
        message: userMessage,
        details: errorMessage,
        hint: "Make sure the 'balance' table exists. Run the SQL script: create_balance_table.sql",
      },
      { status: 500 }
    )
  }
}


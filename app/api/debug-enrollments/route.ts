import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

// Debug route to verify database connection and enrollment data
// Visit: http://localhost:3000/api/debug-enrollments
export async function GET(request: NextRequest) {
  try {
    const result = await pool.query("SELECT * FROM enrollment ORDER BY enrollmentid ASC")
    
    console.log("DEBUG ENROLLMENTS:", result.rows)
    console.log("Total enrollments found:", result.rows.length)
    
    return NextResponse.json({
      success: true,
      count: result.rows.length,
      enrollments: result.rows,
    })
  } catch (err) {
    console.error("DEBUG ERROR:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    return NextResponse.json(
      {
        success: false,
        error: "Debug fetch failed",
        details: errorMessage,
      },
      { status: 500 }
    )
  }
}




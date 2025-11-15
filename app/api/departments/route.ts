import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function GET(request: NextRequest) {
  try {
    const result = await pool.query(
      `SELECT DISTINCT TRIM(UPPER(dept)) AS dept
       FROM course
       WHERE dept IS NOT NULL AND TRIM(dept) != ''
       ORDER BY dept`
    )

    const departments = result.rows.map((row) => row.dept).filter(Boolean)

    return NextResponse.json({
      departments,
    })
  } catch (err) {
    console.error("Error fetching departments:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    return NextResponse.json(
      {
        message: "Failed to fetch departments",
        details: errorMessage,
      },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")

    if (!studentId) {
      return NextResponse.json({ message: "Student ID is required" }, { status: 400 })
    }

    const normalizedId = studentId.trim().toUpperCase()

    const completedResult = await pool.query(
      `SELECT 
         cs.courseid, 
         COALESCE(cs.coursename, c.title, 'Course ' || cs.courseid) as title,
         COALESCE(cs.coursename, c.title, 'Course ' || cs.courseid) as coursename,
         COALESCE(cs.credits, c.credits, 3) as credits,
         COALESCE(cs.semester, 'N/A') as semester,
         cs.completed_date
       FROM completed_courses cs
       LEFT JOIN course c ON c.courseid::text = cs.courseid::text
       WHERE UPPER(TRIM(cs.studentid)) = $1
       ORDER BY cs.completed_date DESC`,
      [normalizedId]
    )

    return NextResponse.json({
      completedCourses: completedResult.rows,
    })
  } catch (err) {
    console.error("Error fetching completed courses:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    return NextResponse.json(
      {
        message: "Failed to fetch completed courses",
        details: errorMessage,
      },
      { status: 500 }
    )
  }
}

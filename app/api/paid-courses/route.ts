import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const studentId = url.searchParams.get("studentId")

    if (!studentId) {
      return NextResponse.json({ message: "Missing studentId" }, { status: 400 })
    }

    const normalizedStudentId = studentId.trim().toUpperCase()

    // Get paid courses with course details
    // Use coursename and semester from paid_courses table (or fallback to course table)
    const paid = await pool.query(
      `SELECT 
         p.studentid,
         p.courseid,
         COALESCE(p.coursename, c.title, 'Course ' || p.courseid) as title,
         COALESCE(p.coursename, c.title, 'Course ' || p.courseid) as coursename,
         COALESCE(p.credits, 3) as credits,
         COALESCE(p.semester, 'N/A') as semester,
         COALESCE(p.paiddatetime, p.paid_date, NOW()) as paid_date
       FROM paid_courses p
       LEFT JOIN course c ON CAST(c.courseid AS TEXT) = p.courseid
       WHERE UPPER(TRIM(p.studentid)) = $1
       ORDER BY COALESCE(p.paiddatetime, p.paid_date, NOW()) DESC`,
      [normalizedStudentId]
    )

    return NextResponse.json(paid.rows)
  } catch (err: any) {
    console.error("Paid courses fetch error:", err)
    return NextResponse.json(
      { message: "Failed to load paid courses", details: err.message },
      { status: 500 }
    )
  }
}


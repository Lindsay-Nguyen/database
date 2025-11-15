// app/api/student-info/route.ts
import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url)
    const studentIdParam = url.searchParams.get("studentId")

    if (!studentIdParam) {
      return NextResponse.json(
        { message: "Missing studentId" },
        { status: 400 }
      )
    }

    const normalizedId = studentIdParam.trim().toUpperCase()

    // 1) Load student info (but do NOT fail if missing)
    const studentResult = await pool.query(
      `SELECT studentid, name, email
       FROM student
       WHERE UPPER(TRIM(studentid)) = $1`,
      [normalizedId]
    )

    const student =
      studentResult.rows[0] ?? {
        studentid: normalizedId,
        name: null,
        email: null,
      }

    // 2) Load ALL enrollments with course title and paid status
    const enrollmentResult = await pool.query(
      `SELECT 
          e.enrollmentid,
          e.courseid,
          e.credits,
          e.enrollment_date,
          c.title,
          (p.courseid IS NOT NULL) AS ispaid
        FROM enrollment e
        LEFT JOIN course c
          ON c.courseid::text = e.courseid::text
        LEFT JOIN paid_courses p
          ON UPPER(TRIM(p.studentid)) = $1
         AND p.courseid::text = e.courseid::text
        WHERE UPPER(TRIM(e.studentid)) = $1
        ORDER BY e.enrollmentid ASC`,
      [normalizedId]
    )

    // 3) Load the latest amount_due row (for payment history)
    const balanceResult = await pool.query(
      `SELECT total_due, status
       FROM amount_due
       WHERE UPPER(TRIM(studentid)) = $1
       ORDER BY 
         CASE WHEN dueid IS NOT NULL THEN dueid ELSE 0 END DESC,
         CASE WHEN updated_at IS NOT NULL THEN updated_at ELSE created_at END DESC NULLS LAST
       LIMIT 1`,
      [normalizedId]
    )

    const amountDue = balanceResult.rows.length > 0 
      ? Number(balanceResult.rows[0]?.total_due ?? 0)
      : 0
    const amountDueStatus = balanceResult.rows.length > 0
      ? balanceResult.rows[0]?.status ?? 'unpaid'
      : 'unpaid'

    // 4) Return everything to the frontend with correct structure
    return NextResponse.json(
      {
        student,
        enrollments: enrollmentResult.rows.map((row) => ({
          enrollmentId: row.enrollmentid,
          courseId: row.courseid,
          title: row.title || `Course ${row.courseid}`,
          credits: row.credits,
          enrollmentDate: row.enrollment_date,
          isPaid: Boolean(row.ispaid),
        })),
        amountDue,
        amountDueStatus, // Include status for front-end to determine if paid
      },
      { status: 200 }
    )
  } catch (err) {
    console.error("❌ student-info error:", err)
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json(
      {
        message: "Failed to fetch student information",
        details: message,
      },
      { status: 500 }
    )
  }
}

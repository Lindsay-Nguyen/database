import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"
import { updateAmountDue } from "../../../lib/updateAmountDue"

export async function POST(request: NextRequest) {
  const client = await pool.connect()
  try {
    const { studentId, courseIds } = await request.json()

    if (!studentId || !Array.isArray(courseIds) || courseIds.length === 0) {
      return NextResponse.json({ message: "Invalid input" }, { status: 400 })
    }

    const normalizedStudentId = String(studentId).trim().toUpperCase()

    await client.query("BEGIN")

    for (const rawCourseId of courseIds) {
      const trimmedCourseId = String(rawCourseId ?? "").trim()
      if (!trimmedCourseId) {
        continue
      }

      const creditRes = await client.query("SELECT credits FROM course WHERE courseid = $1", [trimmedCourseId])
      const credits = creditRes.rows[0]?.credits ?? 3

      await client.query(
          `INSERT INTO enrollment (studentid, courseid, credits, enrollment_date, status)
           VALUES ($1, $2, $3, CURRENT_TIMESTAMP, 'enrolled')
           ON CONFLICT (studentid, courseid)
           DO UPDATE SET 
           status = 'enrolled',
             credits = EXCLUDED.credits,
           enrollment_date = CURRENT_TIMESTAMP`,
          [normalizedStudentId, trimmedCourseId, credits]
        )
    }

    // After inserting into enrollment, create a NEW amount_due row (maintain history)
    const newAmountDueResult = await client.query(
      `SELECT COALESCE(SUM(credits), 0) * 250 AS total_due
       FROM enrollment
       WHERE UPPER(TRIM(studentid)) = $1`,
      [normalizedStudentId]
    )

    const newTotalDue = Number(newAmountDueResult.rows[0]?.total_due ?? 0)

    // Insert a new row into amount_due (don't update existing rows - maintain history)
    await client.query(
      `INSERT INTO amount_due (studentid, total_due, status)
       VALUES ($1, $2, CASE WHEN $2 = 0 THEN 'paid' ELSE 'unpaid' END)`,
      [normalizedStudentId, newTotalDue]
    )

    await client.query("COMMIT")
    return NextResponse.json({ message: "Enrollment successful" })
  } catch (err) {
    await client.query("ROLLBACK")
    console.error("Error enrolling:", err)
    return NextResponse.json({ message: "Failed to enroll" }, { status: 500 })
  } finally {
    client.release()
  }
}


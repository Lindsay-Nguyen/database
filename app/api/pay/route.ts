import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function POST(req: NextRequest) {
  const client = await pool.connect()

  try {
    const { studentId } = await req.json()
    
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: "Missing studentId" },
        { status: 400 }
      )
    }

    const normalizedStudentId = studentId.trim().toUpperCase()

    await client.query("BEGIN")

    // 1. Get latest amount_due row
    const dueRes = await client.query(
      `SELECT dueid, total_due 
       FROM amount_due
       WHERE UPPER(TRIM(studentid)) = $1
       AND status = 'unpaid'
       ORDER BY dueid DESC
       LIMIT 1`,
      [normalizedStudentId]
    )

    if (dueRes.rows.length === 0) {
      await client.query("ROLLBACK")
      return NextResponse.json({
        success: false,
        message: "No outstanding payments."
      })
    }

    const { dueid, total_due } = dueRes.rows[0]
    const totalDue = Number(total_due ?? 0)

    // 2. Check balance (balance table uses 'amount' column)
    const balanceRes = await client.query(
      `SELECT amount FROM balance WHERE UPPER(TRIM(studentid)) = $1`,
      [normalizedStudentId]
    )

    if (balanceRes.rows.length === 0) {
      await client.query("ROLLBACK")
      return NextResponse.json({
        success: false,
        message: "Student has no balance record."
      })
    }

    const balance = Number(balanceRes.rows[0].amount ?? 0)

    if (balance < totalDue) {
      await client.query("ROLLBACK")
      return NextResponse.json({
        success: false,
        message: "Insufficient balance."
      })
    }

    // 3. Deduct balance
    await client.query(
      `UPDATE balance
       SET amount = amount - $2,
           updated_at = NOW()
       WHERE UPPER(TRIM(studentid)) = $1`,
      [normalizedStudentId, totalDue]
    )

    // 4. Mark this amount_due as paid
    await client.query(
      `UPDATE amount_due
       SET status = 'paid'
       WHERE dueid = $1`,
      [dueid]
    )

    // 5. Ensure completed_courses table has required columns
    try {
      await client.query(`
        ALTER TABLE completed_courses
        ADD COLUMN IF NOT EXISTS coursename VARCHAR(100),
        ADD COLUMN IF NOT EXISTS credits INT,
        ADD COLUMN IF NOT EXISTS semester VARCHAR(20)
      `)
    } catch (tableErr) {
      // Columns might already exist, ignore
      console.log("completed_courses table column check:", tableErr)
    }

    // 6. Move enrolled courses → completed_courses
    // Get enrolled courses with course details (enrollment table doesn't have coursename/semester directly)
    const enrollRes = await client.query(
      `SELECT 
        e.courseid,
        e.credits,
        COALESCE(c.title, 'Course ' || e.courseid) as coursename,
        COALESCE(s.term || ' ' || s.year::text, 'N/A') as semester
      FROM enrollment e
      LEFT JOIN course c ON c.courseid::text = e.courseid::text
      LEFT JOIN classsection cs ON cs.courseid::text = e.courseid::text
      LEFT JOIN semester s ON s.semesterid = cs.semesterid
      WHERE UPPER(TRIM(e.studentid)) = $1`,
      [normalizedStudentId]
    )

    for (const row of enrollRes.rows) {
      await client.query(
        `INSERT INTO completed_courses (studentid, courseid, coursename, credits, semester, completed_date)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (studentid, courseid) DO UPDATE SET
           coursename = EXCLUDED.coursename,
           credits = EXCLUDED.credits,
           semester = EXCLUDED.semester,
           completed_date = NOW()`,
        [
          normalizedStudentId,
          row.courseid,
          row.coursename || `Course ${row.courseid}`,
          row.credits || 3,
          row.semester || 'N/A',
        ]
      )
    }

    // 7. Delete from enrollment
    await client.query(
      `DELETE FROM enrollment WHERE UPPER(TRIM(studentid)) = $1`,
      [normalizedStudentId]
    )

    await client.query("COMMIT")

    // 8. Return success for UI update
    return NextResponse.json({
      success: true,
      newTotalDue: 0,
      status: "Paid in full"
    })
  } catch (err: any) {
    await client.query("ROLLBACK")
    console.error("PAYMENT ERROR:", err)
    return NextResponse.json({
      success: false,
      error: err.message
    }, { status: 500 })
  } finally {
    client.release()
  }
}

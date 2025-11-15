import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function POST(request: NextRequest) {
  const client = await pool.connect()

  try {
    const { studentId } = await request.json()

    if (!studentId) {
      return NextResponse.json({ message: "Missing studentId" }, { status: 400 })
    }

    // Calculate total amount due based on enrolled courses
    const result = await client.query(
      `SELECT COALESCE(SUM(credits), 0) * 250 AS total_due
         FROM enrollment
       WHERE studentid = $1 AND status = 'enrolled'`,
      [studentId]
      )

    const totalDue = Number(result.rows[0]?.total_due ?? 0)

    if (totalDue <= 0) {
      return NextResponse.json({ message: "No tuition due" })
    }

    await client.query(
        `INSERT INTO payment (studentid, amount, due_date, status, description)
       VALUES ($1, $2, CURRENT_DATE + INTERVAL '30 days', 'pending', CONCAT('Tuition for enrolled courses - ', $2, ' USD'))
         ON CONFLICT (studentid)
       DO UPDATE SET amount = EXCLUDED.amount,
                     due_date = CURRENT_DATE + INTERVAL '30 days',
                     status = 'pending',
                     description = CONCAT('Tuition for enrolled courses - ', EXCLUDED.amount, ' USD')`,
      [studentId, totalDue]
      )

    return NextResponse.json({ message: "Payment record created or updated" })
  } catch (err) {
    console.error("Payment creation failed:", err)
    const message = err instanceof Error ? err.message : "Unknown error"
    return NextResponse.json(
      { message: "Failed to apply payment", details: message },
      { status: 500 }
    )
  } finally {
    client.release()
  }
}


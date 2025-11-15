import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"
import { updateAmountDue } from "../../../lib/updateAmountDue"

export async function GET(request: NextRequest) {
  const client = await pool.connect()

  try {
    const { searchParams } = new URL(request.url)
    const studentId = searchParams.get("studentId")

    if (!studentId) {
      client.release()
      return NextResponse.json({ message: "Missing studentId" }, { status: 400 })
    }

    const normalizedStudentId = studentId.trim().toUpperCase()

    await client.query("BEGIN")
    const totalDue = await updateAmountDue(client, normalizedStudentId)
    await client.query("COMMIT")

    return NextResponse.json({
      total_due: totalDue,
      status: totalDue === 0 ? "paid" : "unpaid",
    })
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined)
    console.error("❌ Error fetching amount due:", error)
    return NextResponse.json({ message: "Failed to load amount due" }, { status: 500 })
  } finally {
    client.release()
  }
}


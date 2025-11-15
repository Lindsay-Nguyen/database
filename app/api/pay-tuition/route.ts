import { NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function POST(request: Request) {
  const client = await pool.connect()

  try {
    const { studentId, amount } = await request.json()

    if (!studentId || amount === undefined) {
      return NextResponse.json({ message: "Missing required fields" }, { status: 400 })
    }

    const normalizedStudentId = studentId.toUpperCase().trim()
    const paymentAmount = Number(amount)

    if (Number.isNaN(paymentAmount) || paymentAmount <= 0) {
      return NextResponse.json(
        { message: "Invalid payment amount provided" },
        { status: 400 }
      )
    }

    await client.query("BEGIN")

    // Mark all pending or overdue payments as paid
    const updatePayments = await client.query(
      `UPDATE payment
       SET status = 'paid',
           paid_date = NOW()
       WHERE studentid = $1 AND status IN ('pending', 'overdue')
       RETURNING paymentid, amount`,
      [normalizedStudentId]
    )

    const paidPayments = updatePayments.rows.map((row) => ({
      paymentId: row.paymentid,
      amount: Number(row.amount),
    }))

    // Update the student's outstanding balance (subtract the payment amount but never below zero)
    const balanceResult = await client.query(
      `SELECT amount FROM balance WHERE studentid = $1 FOR UPDATE`,
      [normalizedStudentId]
    )

    let newBalance: number | null = null

    if (balanceResult.rows.length > 0) {
      const currentBalance = Number(balanceResult.rows[0].amount ?? 0)
      newBalance = Math.max(0, Number((currentBalance - paymentAmount).toFixed(2)))

      await client.query(
        `UPDATE balance
         SET amount = $1,
             updated_at = NOW()
         WHERE studentid = $2`,
        [newBalance, normalizedStudentId]
      )
    }

    await client.query(
      `INSERT INTO amount_due (studentid, total_due, status)
       VALUES ($1, 0, 'paid')
       ON CONFLICT (studentid)
       DO UPDATE SET total_due = 0, status = 'paid'`,
      [normalizedStudentId]
    )

    await client.query("COMMIT")

    return NextResponse.json({
      message: "Tuition payment successful",
      paymentsUpdated: updatePayments.rowCount,
      paymentIds: paidPayments.map((payment) => payment.paymentId),
      latestPayment: paidPayments.length > 0 ? paidPayments[paidPayments.length - 1] : undefined,
      newBalance: newBalance ?? undefined,
      totalDue: 0,
    })
  } catch (err: unknown) {
    await client.query("ROLLBACK").catch(() => {})
    console.error("❌ Error processing tuition payment:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    return NextResponse.json(
      { message: "Failed to process payment", details: errorMessage },
      { status: 500 }
    )
  } finally {
    client.release()
  }
}

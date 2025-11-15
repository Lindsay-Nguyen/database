import { type PoolClient } from "pg"

/** Tuition price per credit hour */
export const PRICE_PER_CREDIT = 250

/** Get total enrolled credits for a student */
export async function getEnrolledCredits(client: PoolClient, studentId: string) {
  const res = await client.query(
    `SELECT COALESCE(SUM(COALESCE(credits, 3)), 0) AS total_credits
     FROM enrollment
     WHERE studentid = $1 AND status = 'enrolled'`,
    [studentId]
  )
  return Number(res.rows[0]?.total_credits || 0)
}

/** Recompute tuition from enrollment and write to amount_due */
export async function recalcAmountDueFromEnrollment(client: PoolClient, studentId: string) {
  const credits = await getEnrolledCredits(client, studentId)
  const tuition = credits * PRICE_PER_CREDIT

  // subtract all paid payments to compute net due
  const payRes = await client.query(
    `SELECT COALESCE(SUM(amount),0) AS total_paid
     FROM payment
     WHERE studentid = $1 AND status = 'paid'`,
    [studentId]
  )
  const totalPaid = Number(payRes.rows[0]?.total_paid || 0)
  const remaining = Math.max(tuition - totalPaid, 0)

  await client.query(
    `INSERT INTO amount_due (studentid, total_due, status, updated_at)
     VALUES ($1, $2, CASE WHEN $2 > 0 THEN 'unpaid' ELSE 'paid' END, CURRENT_TIMESTAMP)
     ON CONFLICT (studentid)
     DO UPDATE SET total_due = EXCLUDED.total_due,
                   status = CASE WHEN EXCLUDED.total_due > 0 THEN 'unpaid' ELSE 'paid' END,
                   updated_at = CURRENT_TIMESTAMP`,
    [studentId, remaining]
  )

  return { credits, tuition, totalPaid, remaining }
}

/** Maintain/refresh a single “pending” payment row that mirrors current tuition */
export async function upsertPendingPaymentFromEnrollment(client: PoolClient, studentId: string) {
  const credits = await getEnrolledCredits(client, studentId)
  const tuition = credits * PRICE_PER_CREDIT

  // if nothing due, mark any existing pending as paid 0
  if (tuition <= 0) {
    await client.query(
      `UPDATE payment
       SET amount = 0, status = 'paid'
       WHERE studentid = $1 AND status IN ('pending','overdue')`,
      [studentId]
    )
    return { credits, tuition }
  }

  // if there is tuition, upsert a pending/overdue row to reflect it
  const description = `Tuition (${credits} credits @ $${PRICE_PER_CREDIT})`
  const updateResult = await client.query(
    `UPDATE payment
     SET amount = $1,
         due_date = CURRENT_DATE + INTERVAL '30 days',
         status = 'pending',
         description = $2
     WHERE studentid = $3 AND status IN ('pending','overdue')`,
    [tuition, description, studentId]
  )

  if (updateResult.rowCount === 0) {
    await client.query(
      `INSERT INTO payment (studentid, amount, status, due_date, description)
       VALUES ($1, $2, 'pending', CURRENT_DATE + INTERVAL '30 days', $3)`,
      [studentId, tuition, description]
    )
  }

  return { credits, tuition }
}

/** Apply a payment: create a PAID record, subtract from amount_due, cap at zero, update balance if you track it */
export async function applyPayment(
  client: PoolClient,
  studentId: string,
  amount: number,
  description: string | null = null
) {
  const amt = Math.max(Number(amount || 0), 0)
  if (amt <= 0) return { applied: 0 }

  // record the paid payment
  const paymentInsert = await client.query(
    `INSERT INTO payment (studentid, amount, status, paid_date, description)
     VALUES ($1, $2, 'paid', CURRENT_DATE, COALESCE($3, 'Tuition payment'))
     RETURNING paymentid, studentid, amount, paid_date, description`,
    [studentId, amt, description]
  )
  const payment = paymentInsert.rows[0] ?? null

  // update amount_due by re-calculating from enrollment minus all paid
  const { remaining } = await recalcAmountDueFromEnrollment(client, studentId)

  // optional: if you use balance wallet, subtract the payment from balance
  await client.query(
    `UPDATE balance
     SET amount = GREATEST(amount - $1, 0), updated_at = CURRENT_TIMESTAMP
     WHERE studentid = $2`,
    [amt, studentId]
  )

  return { applied: amt, remaining, payment }
}


/**
 * Recalculate and update amount_due for a student dynamically.
 */
export async function updateAmountDue(client: any, studentId: string) {
  const normalizedStudentId = String(studentId).trim().toUpperCase()

  try {
    const { rows } = await client.query(
      `
        SELECT COALESCE(SUM(e.credits), 0) * 250 AS total_due
        FROM enrollment e
        WHERE e.studentid = $1
      `,
      [normalizedStudentId]
    )

    const totalDue = Number(rows[0]?.total_due || 0)

    await client.query(
      `
        INSERT INTO amount_due (studentid, total_due, status)
        VALUES ($1, $2, CASE WHEN $2 = 0 THEN 'paid' ELSE 'unpaid' END)
        ON CONFLICT (studentid)
        DO UPDATE
          SET total_due = EXCLUDED.total_due,
              status    = CASE WHEN EXCLUDED.total_due = 0 THEN 'paid' ELSE 'unpaid' END
      `,
      [normalizedStudentId, totalDue]
    )

    console.log(`💰 Updated amount_due for ${normalizedStudentId}: $${totalDue}`)
    return totalDue
  } catch (err) {
    console.error("Error updating amount_due:", err)
    throw err
  }
}




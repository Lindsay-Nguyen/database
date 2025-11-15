import express from "express"
import { pool } from "../db.js"

const router = express.Router()

router.get("/", async (req, res) => {
  const { student_id: studentId } = req.query
  if (!studentId) return res.status(400).json({ error: "Missing student_id" })

  try {
    const { rows } = await pool.query(
      `
      SELECT e.enrollmentid, e.studentid, e.courseid, e.enrollment_date, e.credits, c.title
      FROM enrollment e
      JOIN course c ON e.courseid = c.courseid
      WHERE e.studentid = $1
      ORDER BY e.enrollmentid ASC
      `,
      [studentId]
    )
    res.json(rows)
  } catch (err) {
    console.error("Error fetching enrollments:", err)
    res.status(500).json({ error: "Database error fetching enrollments" })
  }
})

router.delete("/", async (req, res) => {
  const { student_id: studentId, course_ids: courseIds } = req.body ?? {}

  if (!studentId || !Array.isArray(courseIds) || courseIds.length === 0) {
    return res.status(400).json({ error: "student_id and course_ids required" })
  }

  try {
    await pool.query(
      `
      DELETE FROM enrollment
      WHERE studentid = $1 AND courseid = ANY($2::int[])
      `,
      [studentId, courseIds]
    )

    const { rows } = await pool.query(
      `
      SELECT e.enrollmentid, e.studentid, e.courseid, e.enrollment_date, e.credits, c.title
      FROM enrollment e
      JOIN course c ON e.courseid = c.courseid
      WHERE e.studentid = $1
      ORDER BY e.enrollmentid ASC
      `,
      [studentId]
    )

    res.json({ success: true, remaining: rows })
  } catch (err) {
    console.error("Error deleting enrollments:", err)
    res.status(500).json({ error: "Failed to drop courses" })
  }
})

export default router






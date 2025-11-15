import { NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"

export async function POST(req: NextRequest) {
  try {
    const { studentId, enrollmentIds } = await req.json()

    if (!studentId || !enrollmentIds || enrollmentIds.length === 0) {
      return NextResponse.json(
        { message: "No courses selected" },
        { status: 400 }
      )
    }

    // 1. Check if any selected courses are paid (NOT allowed to drop)
    const paidCheck = await pool.query(
      `SELECT courseid 
       FROM paid_courses 
       WHERE studentid = $1 
         AND courseid = ANY(
            SELECT courseid FROM enrollment WHERE enrollmentid = ANY($2::int[])
         )`,
      [studentId, enrollmentIds]
    )

    if (paidCheck.rows.length > 0) {
      return NextResponse.json(
        {
          message: "You cannot drop a course that has been paid.",
          blockedCourses: paidCheck.rows,
        },
        { status: 403 }
      )
    }

    // 2. Delete allowed (unpaid) enrollments
    const deleteResult = await pool.query(
      `DELETE FROM enrollment WHERE enrollmentid = ANY($1::int[])`,
      [enrollmentIds]
    )

    return NextResponse.json({ 
      success: true,
      message: "Courses dropped successfully",
      droppedCount: deleteResult.rowCount
    })
  } catch (err: any) {
    console.error("Drop Error:", err)
    return NextResponse.json(
      { message: err.message || "Failed to drop courses" },
      { status: 500 }
    )
  }
}

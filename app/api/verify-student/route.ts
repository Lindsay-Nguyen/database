import { type NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { studentId, password } = await request.json()

    if (!studentId || studentId.trim() === "") {
      return NextResponse.json({ message: "Student ID is required" }, { status: 400 })
    }

    if (!password || password.trim() === "") {
      return NextResponse.json({ message: "Password is required" }, { status: 400 })
    }

    // Check if student ID exists in database
    const result = await pool.query(
      "SELECT studentid, name, email, password FROM student WHERE studentid = $1",
      [studentId.toUpperCase().trim()]
    )

    if (result.rows.length === 0) {
      return NextResponse.json(
        { message: "Student ID not found. Please sign up first." },
        { status: 401 }
      )
    }

    const student = result.rows[0]

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, student.password)

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid password. Please try again." },
        { status: 401 }
      )
    }

    console.log(`✅ Student logged in: ${student.studentid}`)

    return NextResponse.json({
      success: true,
      message: "Login successful",
      student: {
        id: student.studentid,
        name: student.name || student.studentid,
        email: student.email,
      },
    })
  } catch (err) {
    console.error("❌ Error verifying student:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    return NextResponse.json(
      {
        message: "Internal server error",
        details: errorMessage,
      },
      { status: 500 }
    )
  }
}

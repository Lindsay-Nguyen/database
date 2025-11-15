import { type NextRequest, NextResponse } from "next/server"
import { pool } from "../../../db.js"
import bcrypt from "bcryptjs"

// Handle POST request to /api/signup
export async function POST(request: NextRequest) {
  try {
    const { studentId, name, email, password } = await request.json()

    if (!studentId || studentId.trim() === "") {
      return NextResponse.json({ message: "Student ID is required" }, { status: 400 })
    }

    if (!password || password.trim() === "") {
      return NextResponse.json({ message: "Password is required" }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ message: "Password must be at least 6 characters" }, { status: 400 })
    }

    // Check if student already exists
    const checkResult = await pool.query(
      "SELECT studentid FROM student WHERE studentid = $1",
      [studentId.toUpperCase().trim()]
    )

    if (checkResult.rows.length > 0) {
      return NextResponse.json(
        { message: "Student ID already exists. Please login instead." },
        { status: 409 }
      )
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Insert new student into database
    const result = await pool.query(
      `INSERT INTO student (studentid, name, email, password) 
       VALUES ($1, $2, $3, $4) 
       RETURNING studentid, name, email`,
      [
        studentId.toUpperCase().trim(),
        name || null,
        email || null,
        hashedPassword,
      ]
    )

    console.log(`✅ New student registered: ${result.rows[0].studentid}`)

    return NextResponse.json({
      success: true,
      message: "Account created successfully",
      student: {
        id: result.rows[0].studentid,
        name: result.rows[0].name,
        email: result.rows[0].email,
      },
    })
  } catch (err) {
    console.error("❌ Error signing up student:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    // Check if it's a table doesn't exist error
    let userMessage = "Failed to create account"
    if (errorMessage.includes("does not exist") || errorMessage.includes("relation") || errorMessage.includes("student")) {
      userMessage = "Database table 'student' does not exist. Please create it first."
    }
    
    return NextResponse.json(
      {
        message: userMessage,
        details: errorMessage,
        hint: "Make sure the 'student' table exists in your database. Run the SQL script: create_student_table.sql",
      },
      { status: 500 }
    )
  }
}


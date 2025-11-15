import { pool } from "../../../db.js"

// Handle GET request to /api/courses-filter?year=2025&term=Spring&dept=ENGL
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const year = searchParams.get("year")
    const term = searchParams.get("term")
    const dept = searchParams.get("dept")
    const studentId = searchParams.get("studentId")

    // Build the query with optional WHERE clause based on student selections
    // Following the specified SQL structure
    let query = `
      SELECT 
        s.year,
        s.term,
        s.startdate,
        s.enddate,
        c.courseid,
        c.title,
        c.credits,
        c.dept,
        cs.instructor,
        cs.capacity,
        cs.room,
        cs.schedule
      FROM 
        course c
      JOIN 
        classsection cs ON c.courseid = cs.courseid
      JOIN 
        semester s ON cs.semesterid = s.semesterid
    `

    const conditions: string[] = []
    const params: any[] = []
    let paramIndex = 1

    // Add WHERE clause conditions based on student filter selections
    if (year) {
      conditions.push(`s.year = $${paramIndex}`)
      params.push(year)
      paramIndex++
    }

    if (term) {
      conditions.push(`s.term = $${paramIndex}`)
      params.push(term)
      paramIndex++
    }

    if (dept) {
      conditions.push(`TRIM(UPPER(c.dept)) = $${paramIndex}`)
      params.push(dept.trim().toUpperCase())
      paramIndex++
    }

    if (studentId) {
      conditions.push(`
        c.courseid NOT IN (
          SELECT courseid
          FROM completed_courses
          WHERE studentid = $${paramIndex}
        )
      `)
      params.push(studentId.toUpperCase().trim())
      paramIndex++
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ")
    }

    query += " ORDER BY s.year, s.term, c.courseid"

    console.log("📊 Executing query with params:", { year, term, dept, params })

    const result = await pool.query(query, params)

    console.log(`✅ Fetched ${result.rows.length} course sections`)

    // Return the results directly (no grouping needed since we want all sections)
    return new Response(JSON.stringify(result.rows), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
  } catch (err) {
    console.error("❌ Error fetching filtered courses:", err)
    const errorMessage = err instanceof Error ? err.message : String(err)
    
    return new Response(
      JSON.stringify({ 
        error: "Failed to fetch courses",
        details: errorMessage
      }), 
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    )
  }
}


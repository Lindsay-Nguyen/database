import { pool } from "../../../db.js"; // adjust path if your db.js is elsewhere

// Handle GET request to /api/catalog
export async function GET() {
  try {
    console.log("📊 Fetching catalog from database...");
    console.log("Database config:", {
      host: process.env.PGHOST,
      database: process.env.PGDATABASE,
      user: process.env.PGUSER,
      port: process.env.PGPORT,
    });

    const result = await pool.query(`
      SELECT 
        c.courseid AS course_id,
        c.title AS course_title,
        COALESCE(p.courseid::text, 'NONE') AS prerequisite_id,
        COALESCE(p.title, 'NONE') AS prerequisite_title
      FROM 
        course c
      LEFT JOIN 
        prerequisite pr ON c.courseid = pr.courseid
      LEFT JOIN 
        course p ON pr.prereqcourseid = p.courseid
      ORDER BY 
        c.courseid;
    `);

    console.log(`✅ Fetched ${result.rows.length} course records`);

    // Return results as JSON
    return new Response(JSON.stringify(result.rows), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("❌ Error fetching catalog:", err);
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("Full error details:", err);
    
    return new Response(
      JSON.stringify({ 
        error: "Failed to fetch catalog",
        details: errorMessage,
        hint: "Check if tables 'course' and 'prerequisite' exist with correct column names"
      }), 
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

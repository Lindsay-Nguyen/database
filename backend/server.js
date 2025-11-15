import express from "express"
import cors from "cors"
import enrollmentsRouter from "./routes/enrollments.js"

const app = express()
const PORT = Number(process.env.PORT ?? 5000)

app.use(cors())
app.use(express.json())

app.use("/api/enrollments", enrollmentsRouter)

app.get("/health", (_req, res) => {
  res.json({ status: "ok" })
})

app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err)
  res.status(500).json({ error: "Internal server error" })
})

app.listen(PORT, () => {
  console.log(`Backend server listening on port ${PORT}`)
})

export default app






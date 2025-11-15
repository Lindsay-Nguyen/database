"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Header from "@/components/header"
import { useStudent } from "@/components/student-context"

interface CompletedCourse {
  courseid: string
  title: string
  completed_date: string
}

export default function CompletedCoursesPage() {
  const { isLoggedIn, studentId } = useStudent()
  const router = useRouter()
  const [completedCourses, setCompletedCourses] = useState<CompletedCourse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchCompletedCourses = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch(`/api/completed-courses?studentId=${studentId}`)

      let data: any = null
      try {
        data = await response.json()
      } catch (parseErr) {
        console.error("Error parsing completed courses response:", parseErr)
      }

      if (!response.ok) {
        if (data?.details && (data.details.includes("does not exist") || data.details.includes("completed_courses"))) {
          setError("Completed courses table not found. Please run create_completed_courses_table.sql in your database.")
        } else {
          setError(data?.message || `Failed to fetch completed courses (status ${response.status})`)
        }
        setCompletedCourses([])
        return
      }

      // The API now returns courses with details
      setCompletedCourses(data?.completedCourses || [])
      setError(null)
    } catch (err) {
      console.error("Error fetching completed courses:", err)
      setError(err instanceof Error ? err.message : "Failed to load completed courses")
      setCompletedCourses([])
    } finally {
      setLoading(false)
    }
  }, [studentId])

  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/")
      return
    }

    if (studentId) {
      fetchCompletedCourses()
    }
  }, [isLoggedIn, studentId, router, fetchCompletedCourses])

  useEffect(() => {
    const handleUpdate = () => {
      if (studentId) {
        fetchCompletedCourses()
      }
    }

    window.addEventListener("completed-courses-updated", handleUpdate)
    return () => {
      window.removeEventListener("completed-courses-updated", handleUpdate)
    }
  }, [studentId, fetchCompletedCourses])

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Header />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-slate-600">Redirecting...</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Header />
        <div className="max-w-6xl mx-auto px-6 py-12">
          <p className="text-slate-600">Loading completed courses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      <div className="max-w-6xl mx-auto px-6 py-12">

        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-6">Completed Courses</h1>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {completedCourses.length === 0 ? (
            <p className="text-slate-600">You haven't completed any courses yet.</p>
          ) : (
            <div className="space-y-4">
              {completedCourses.map((course, index) => (
                <div
                  key={`${course.courseid}-${index}`}
                  className="border-l-4 border-green-600 bg-green-50 p-4 rounded"
                >
                  <div className="mb-2">
                    <h3 className="font-bold text-slate-800 mb-1">{course.title}</h3>
                    <p className="text-sm text-slate-600">Course ID: {course.courseid}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs mt-2">
                    {course.completed_date && (
                      <span className="bg-green-200 text-green-700 px-2 py-1 rounded">
                        Completed: {new Date(course.completed_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}


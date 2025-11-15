"use client"

import { useEffect, useState } from "react"
import { useStudent } from "@/components/student-context"
import Header from "@/components/header"
import { useRouter } from "next/navigation"

interface PaidCourse {
  studentid: string
  courseid: string
  paid_date: string
  title: string | null
  credits: number | null
}

export default function PaidCoursesPage() {
  const { isLoggedIn, studentId } = useStudent()
  const router = useRouter()
  const [paidCourses, setPaidCourses] = useState<PaidCourse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isLoggedIn || !studentId) {
      router.push("/")
      return
    }

    async function load() {
      try {
        setLoading(true)
        const res = await fetch(`/api/paid-courses?studentId=${studentId}`)
        
        if (!res.ok) {
          const errorData = await res.json()
          throw new Error(errorData.message || "Failed to load paid courses")
        }
        
        const data = await res.json()
        setPaidCourses(data)
        setError(null)
      } catch (err: any) {
        console.error("Error loading paid courses:", err)
        setError(err.message || "Failed to load paid courses")
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [isLoggedIn, studentId, router])

  if (!isLoggedIn) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="bg-white rounded-lg shadow-md p-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-6">Paid / Completed Courses</h1>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Loading paid courses...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <p className="text-red-800">{error}</p>
            </div>
          ) : paidCourses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600 text-lg">No paid courses yet.</p>
              <p className="text-gray-500 text-sm mt-2">
                Once you make a payment, your courses will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-3 border border-gray-300 text-left font-semibold text-slate-800">
                      Course
                    </th>
                    <th className="p-3 border border-gray-300 text-left font-semibold text-slate-800">
                      Course ID
                    </th>
                    <th className="p-3 border border-gray-300 text-left font-semibold text-slate-800">
                      Credits
                    </th>
                    <th className="p-3 border border-gray-300 text-left font-semibold text-slate-800">
                      Paid Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paidCourses.map((course, index) => (
                    <tr key={`${course.studentid}-${course.courseid}-${index}`} className="hover:bg-gray-50">
                      <td className="p-3 border border-gray-300">
                        {course.title || `Course ${course.courseid}`}
                      </td>
                      <td className="p-3 border border-gray-300 font-mono text-sm">
                        {course.courseid}
                      </td>
                      <td className="p-3 border border-gray-300">
                        {course.credits ?? "N/A"}
                      </td>
                      <td className="p-3 border border-gray-300">
                        {course.paid_date
                          ? new Date(course.paid_date).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 text-sm text-gray-600">
                <p>Total paid courses: <strong>{paidCourses.length}</strong></p>
              </div>
            </div>
          )}

          <div className="mt-6">
            <button
              onClick={() => router.push("/account")}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to My Account
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}




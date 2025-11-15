"use client"

import { useEffect, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { useStudent } from "./student-context"

interface CourseData {
  course_id: string
  course_title: string
  prerequisite_id: string
  prerequisite_title: string
}

interface Course {
  id: string
  name: string
  prerequisites: string[] // Prerequisite titles for display
  prerequisiteIds: string[] // Prerequisite course IDs for eligibility checking
}

interface CourseListProps {
  referenceOnly?: boolean
}

export default function CourseList({ referenceOnly = false }: CourseListProps) {
  const { studentId, isLoggedIn } = useStudent()
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null)
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(new Set())
  const [completedCourseIds, setCompletedCourseIds] = useState<Set<string>>(new Set())
  const [enrollMessages, setEnrollMessages] = useState<Map<string, { type: 'success' | 'error', text: string }>>(new Map())

  useEffect(() => {
    async function fetchCourses() {
      try {
        setLoading(true)
        const response = await fetch("/api/catalog")
        
        // Log response for debugging
        console.log("API Response status:", response.status, response.statusText)
        
        if (!response.ok) {
          let errorData
          try {
            errorData = await response.json()
            console.error("API Error Response:", errorData)
          } catch (e) {
            errorData = { error: `HTTP ${response.status}: ${response.statusText}` }
          }
          const errorMessage = errorData.details || errorData.error || `Failed to fetch courses (${response.status})`
          throw new Error(errorMessage)
        }
        const data: CourseData[] = await response.json()

        // Group courses by course_id and collect prerequisites
        const courseMap = new Map<string, Course>()
        
        data.forEach((row) => {
          if (!courseMap.has(row.course_id)) {
            courseMap.set(row.course_id, {
              id: row.course_id,
              name: row.course_title,
              prerequisites: [],
              prerequisiteIds: [],
            })
          }
          
          const course = courseMap.get(row.course_id)!
          // Add prerequisite if it's not "NONE"
          if (row.prerequisite_title !== "NONE" && row.prerequisite_id !== "NONE") {
            if (!course.prerequisites.includes(row.prerequisite_title)) {
              course.prerequisites.push(row.prerequisite_title)
            }
            if (!course.prerequisiteIds.includes(row.prerequisite_id)) {
              course.prerequisiteIds.push(row.prerequisite_id)
            }
          }
        })

        setCourses(Array.from(courseMap.values()))
        setError(null)
      } catch (err) {
        console.error("Error fetching courses:", err)
        const errorMsg = err instanceof Error ? err.message : "Failed to load courses. Please try again later."
        setError(errorMsg)
      } finally {
        setLoading(false)
      }
    }

    fetchCourses()
  }, [])

  // Fetch enrolled courses and completed courses when logged in
  useEffect(() => {
    async function fetchEnrolledCourses() {
      if (!isLoggedIn || !studentId) return
      
      try {
        const response = await fetch(`/api/student-info?studentId=${studentId}`)
        if (response.ok) {
          const data = await response.json()
          const enrolledIds = new Set<string>(
            (data.enrolledCourses || []).map((c: any) => c.courseid || c.title).filter((id: any) => id)
          )
          setEnrolledCourseIds(enrolledIds)
        }
      } catch (err) {
        console.error("Error fetching enrolled courses:", err)
      }
    }

    async function fetchCompletedCourses() {
      if (!isLoggedIn || !studentId) return
      
      try {
        const response = await fetch(`/api/completed-courses?studentId=${studentId}`)
        if (response.ok) {
          const data = await response.json()
          // Extract course IDs from completed courses
          const completedIds = new Set<string>(
            (data.completedCourses || []).map((course: any) => course.courseid).filter((id: any) => id)
          )
          setCompletedCourseIds(completedIds)
        }
      } catch (err) {
        console.error("Error fetching completed courses:", err)
      }
    }
    
    fetchEnrolledCourses()
    fetchCompletedCourses()
  }, [isLoggedIn, studentId])

  const handleEnroll = async (courseId: string, courseName: string) => {
    if (!studentId || !isLoggedIn) return

    setEnrollingCourseId(courseId)
    const newMessages = new Map(enrollMessages)
    newMessages.delete(courseId)
    setEnrollMessages(newMessages)

    try {
      const response = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          courseIds: [courseId],
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to enroll")
      }

      if (data.errors && data.errors.length > 0) {
        const errorMsg = data.errors[0].message || "Failed to enroll"
        const newMessages = new Map(enrollMessages)
        newMessages.set(courseId, { type: 'error', text: errorMsg })
        setEnrollMessages(newMessages)
      } else {
        // Success - add to enrolled courses
        setEnrolledCourseIds((prev) => new Set([...prev, courseId, courseName]))
        
        const newMessages = new Map(enrollMessages)
        newMessages.set(courseId, { type: 'success', text: 'Successfully enrolled!' })
        setEnrollMessages(newMessages)
        
        // Remove the message after 3 seconds
        setTimeout(() => {
          setEnrollMessages((prev) => {
            const updated = new Map(prev)
            updated.delete(courseId)
            return updated
          })
        }, 3000)
      }
    } catch (err) {
      console.error("Error enrolling:", err)
      const newMessages = new Map(enrollMessages)
      newMessages.set(courseId, { 
        type: 'error', 
        text: err instanceof Error ? err.message : "Failed to enroll" 
      })
      setEnrollMessages(newMessages)
    } finally {
      setEnrollingCourseId(null)
    }
  }

  const canEnroll = (course: Course): boolean => {
    if (!isLoggedIn) return true // Allow viewing without login (reference mode)
    
    // Check if already enrolled
    if (enrolledCourseIds.has(course.id) || enrolledCourseIds.has(course.name)) {
      return false
    }
    
    // Check if already completed
    if (completedCourseIds.has(course.id)) {
      return false
    }
    
    // Check prerequisites: all prerequisite IDs must be in completedCourseIds
    if (course.prerequisiteIds && course.prerequisiteIds.length > 0) {
      const allPrerequisitesMet = course.prerequisiteIds.every((prereqId) => 
        completedCourseIds.has(prereqId)
      )
      
      if (!allPrerequisitesMet) {
        return false // Prerequisites not met
      }
    }
    
    return true // Eligible to enroll
  }

  const isEnrolled = (course: Course): boolean => {
    return enrolledCourseIds.has(course.id) || enrolledCourseIds.has(course.name)
  }

  const isCompleted = (course: Course): boolean => {
    return completedCourseIds.has(course.id)
  }

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-black mb-2">Course Catalog</h1>
          <p className="text-slate-600">Loading courses...</p>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-black mb-2">Course Catalog</h1>
          <p className="text-red-600">{error}</p>
        </div>
      </main>
    )
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      {/* Header */}
      <div className="mb-12">
        <h1 className="text-4xl font-bold text-black mb-2">Course Catalog</h1>
        <p className="text-slate-600">
          {referenceOnly 
            ? "Reference guide: Check prerequisites to see if you're eligible for courses" 
            : isLoggedIn 
              ? `Explore courses available for ${studentId}` 
              : "Browse all available courses"}
        </p>
        {referenceOnly && (
          <p className="text-sm text-slate-500 mt-2 italic">
            This is a reference catalog. Use "Search Courses" to enroll in courses.
          </p>
        )}
      </div>

      {/* Courses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {courses.length === 0 ? (
          <p className="text-slate-600">No courses found.</p>
        ) : (
          courses.map((course) => {
          const enrolled = isEnrolled(course)
          const completed = isCompleted(course)
          const eligible = canEnroll(course)

          return (
            <div
              key={course.id}
              className={`bg-white rounded-xl border p-6 transition-all ${
                completed
                  ? "border-green-400 bg-green-50"
                  : enrolled
                    ? "border-blue-400 bg-blue-50"
                    : eligible
                      ? "border-blue-400 hover:shadow-lg"
                      : "border-slate-200 hover:shadow-md"
              }`}
            >
              {/* Course Header */}
              <div className="flex items-start gap-3 mb-3">
                <div className="bg-blue-100 rounded-lg p-2 flex-shrink-0 text-lg">📚</div>
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-black">{course.name}</h2>
                  {completed && <span className="text-xs text-green-700 font-semibold">✓ Completed</span>}
                </div>
              </div>

              {/* Prerequisites Section */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-slate-500">🔒</span>
                  <p className="text-xs font-semibold text-slate-600 uppercase">Prerequisites</p>
                </div>

                {course.prerequisites.length > 0 ? (
                  <ul className="space-y-2">
                    {course.prerequisites.map((prereq, idx) => {
                      // Check if prerequisite is completed
                      // Note: This is a simplified check - in production, you'd match by course ID
                      const prereqCompleted = false // Will be improved with proper course title/ID matching
                      return (
                        <li
                          key={idx}
                          className={`text-sm flex items-center gap-2 ${
                            prereqCompleted ? "text-green-600 font-semibold" : "text-slate-600"
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${prereqCompleted ? "bg-green-400" : "bg-slate-400"}`} />
                          {prereq}
                          {prereqCompleted && " ✓"}
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500 italic">NONE</p>
                )}
              </div>

              {/* Enroll Button - Only show if logged in and NOT in reference mode */}
              {isLoggedIn && !referenceOnly && (
                <div className="mt-6">
                  {completed ? (
                    <button
                      disabled
                      className="w-full py-2 rounded-lg font-semibold bg-green-600 text-white cursor-not-allowed"
                    >
                      ✓ Completed
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => handleEnroll(course.id, course.name)}
                        disabled={enrolled || !eligible || enrollingCourseId === course.id}
                        className={`w-full py-2 rounded-lg font-semibold transition-colors ${
                          enrolled
                            ? "bg-green-600 hover:bg-green-700 text-white"
                            : !eligible
                              ? "bg-slate-300 text-slate-600 cursor-not-allowed"
                              : enrollingCourseId === course.id
                                ? "bg-blue-400 text-white cursor-wait"
                                : "bg-blue-600 hover:bg-blue-700 text-white"
                        }`}
                      >
                        {enrollingCourseId === course.id
                          ? "Enrolling..."
                          : enrolled
                            ? "Enrolled"
                            : !eligible
                              ? "Complete Prerequisites"
                              : "Enroll Now"}
                      </button>
                      {enrollMessages.has(course.id) && (
                        <p className={`mt-2 text-xs text-center ${
                          enrollMessages.get(course.id)?.type === 'success'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}>
                          {enrollMessages.get(course.id)?.text}
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
              
              {/* Eligibility Status - Show in reference mode */}
              {referenceOnly && isLoggedIn && (
                <div className="mt-6">
                  <div className={`w-full py-2 rounded-lg font-semibold text-center ${
                    completed
                      ? "bg-green-100 text-green-700 border-2 border-green-300"
                      : enrolled
                        ? "bg-blue-100 text-blue-700 border-2 border-blue-300"
                        : !eligible
                          ? "bg-red-100 text-red-700 border-2 border-red-300"
                          : "bg-green-100 text-green-700 border-2 border-green-300"
                  }`}>
                    {completed
                      ? "✓ Course Completed"
                      : enrolled
                        ? "✓ Currently Enrolled"
                        : !eligible
                          ? "⚠ Prerequisites Not Met"
                          : "✓ Eligible to Enroll"}
                  </div>
                </div>
              )}
            </div>
          )
        })
        )}
      </div>
    </main>
  )
}

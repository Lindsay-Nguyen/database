"use client"

import type React from "react"
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

export interface EnrolledCourseSummary {
  enrollmentid?: number | string
  courseid: string
  title?: string
  credits?: number | null
  enrollment_date?: string
  is_paid?: boolean
  [key: string]: unknown
}

interface StudentContextType {
  studentId: string | null
  isLoggedIn: boolean
  login: (studentId: string) => void
  logout: () => void
  enrolledCourses: EnrolledCourseSummary[]
  enrolledCourseIds: string[]
  enrollCourse: (courseId: string) => void
  unenrollCourse: (courseId: string) => void
  enrolledCoursesLoading: boolean
  enrolledCoursesError: string | null
  setEnrolledCourses: React.Dispatch<React.SetStateAction<EnrolledCourseSummary[]>>
  fetchEnrolledCourses: () => Promise<void>
}

const StudentContext = createContext<StudentContextType | undefined>(undefined)

export function StudentProvider({ children }: { children: React.ReactNode }) {
  const [studentId, setStudentId] = useState<string | null>(null)
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourseSummary[]>([])
  const [enrolledCoursesLoading, setEnrolledCoursesLoading] = useState(false)
  const [enrolledCoursesError, setEnrolledCoursesError] = useState<string | null>(null)

  const normalizedStudentId = useMemo(() => {
    if (!studentId) return null
    return studentId.trim().toUpperCase()
  }, [studentId])

  const fetchEnrolledCourses = useCallback(async () => {
    if (!normalizedStudentId) {
      setEnrolledCourses([])
      setEnrolledCoursesError(null)
      setEnrolledCoursesLoading(false)
      return
    }

    try {
      setEnrolledCoursesLoading(true)
      setEnrolledCoursesError(null)
      const response = await fetch(
        `/api/enrolled-courses?studentId=${encodeURIComponent(normalizedStudentId)}&_t=${Date.now()}`,
        { cache: "no-store" }
      )
      if (!response.ok) {
        const errorBody = await response.text()
        console.warn("Fetch enrolled courses failed:", {
          status: response.status,
          statusText: response.statusText,
          body: errorBody,
        })
        setEnrolledCoursesError("Failed to refresh enrolled courses")
        return
      }
      const data = await response.json()
      const courses = Array.isArray(data.enrolledCourses) ? data.enrolledCourses : []
      setEnrolledCourses(
        courses.map((course: any) => ({
          enrollmentid: course.enrollmentid ?? course.enrollmentId ?? course.enrollment_id,
          courseid: String(course.courseid ?? course.courseId ?? "").trim(),
          title: course.title ?? "",
          credits: course.credits ?? null,
          enrollment_date: course.enrollment_date ?? course.enrollmentDate ?? null,
          is_paid: typeof course.is_paid === "boolean" ? course.is_paid : Boolean(course.isPaid),
        }))
      )
    } catch (err) {
      console.error("Error fetching enrolled courses:", err)
      setEnrolledCoursesError("Unable to load enrolled courses")
    } finally {
      setEnrolledCoursesLoading(false)
    }
  }, [normalizedStudentId])

  useEffect(() => {
    if (normalizedStudentId) {
      void fetchEnrolledCourses()
    } else {
      setEnrolledCourses([])
      setEnrolledCoursesError(null)
      setEnrolledCoursesLoading(false)
    }
  }, [normalizedStudentId, fetchEnrolledCourses])

  const login = useCallback((id: string) => {
    setStudentId(id.trim())
  }, [])

  const logout = useCallback(() => {
    setStudentId(null)
    setEnrolledCourses([])
    setEnrolledCoursesError(null)
    setEnrolledCoursesLoading(false)
  }, [])

  const enrollCourse = useCallback((courseId: string) => {
    setEnrolledCourses((prev) => {
      const normalized = courseId.trim().toUpperCase()
      if (prev.some((course) => String(course.courseid).trim().toUpperCase() === normalized)) {
        return prev
      }
      return [...prev, { courseid: courseId }]
    })
  }, [])

  const unenrollCourse = useCallback((courseId: string) => {
    setEnrolledCourses((prev) => {
      const normalized = courseId.trim().toUpperCase()
      return prev.filter((course) => String(course.courseid).trim().toUpperCase() !== normalized)
    })
  }, [])

  const enrolledCourseIds = useMemo(
    () =>
      enrolledCourses
        .map((course) => String(course.courseid ?? "").trim().toUpperCase())
        .filter((id, index, array) => id && array.indexOf(id) === index),
    [enrolledCourses]
  )

  const contextValue = useMemo<StudentContextType>(
    () => ({
      studentId: normalizedStudentId,
      isLoggedIn: Boolean(normalizedStudentId),
      login,
      logout,
      enrolledCourses,
      enrolledCourseIds,
      enrollCourse,
      unenrollCourse,
      enrolledCoursesLoading,
      enrolledCoursesError,
      setEnrolledCourses,
      fetchEnrolledCourses,
    }),
    [
      normalizedStudentId,
      login,
      logout,
      enrolledCourses,
      enrolledCourseIds,
      enrollCourse,
      unenrollCourse,
      enrolledCoursesLoading,
      enrolledCoursesError,
      setEnrolledCourses,
      fetchEnrolledCourses,
    ]
  )

  return <StudentContext.Provider value={contextValue}>{children}</StudentContext.Provider>
}

export function useStudent() {
  const context = useContext(StudentContext)
  if (context === undefined) {
    throw new Error("useStudent must be used within StudentProvider")
  }
  return context
}

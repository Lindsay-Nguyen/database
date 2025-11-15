"use client"

import { useState } from "react"
import { useStudent } from "@/components/student-context"

interface Course {
  id: string
  title: string
  description: string
  year: string
  term: string
  credits: number
  difficulty: string
}

export default function CourseResults({ courses }: { courses: Course[] }) {
  const { enrolledCourseIds, enrollCourse, unenrollCourse } = useStudent()
  const [enrollmentMessage, setEnrollmentMessage] = useState<string>("")

  const handleEnroll = (course: Course) => {
    const normalizedId = course.id.trim().toUpperCase()
    if (enrolledCourseIds.includes(normalizedId)) {
      unenrollCourse(normalizedId)
      setEnrollmentMessage(`Unenrolled from ${course.title}`)
    } else {
      enrollCourse(normalizedId)
      setEnrollmentMessage(`Successfully enrolled in ${course.title}`)
    }

    // Clear message after 3 seconds
    setTimeout(() => setEnrollmentMessage(""), 3000)
  }

  if (courses.length === 0) {
    return (
      <div className="bg-white rounded-lg p-8 shadow-md text-center">
        <p className="text-slate-600">No courses found matching your filters.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {enrollmentMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg">
          {enrollmentMessage}
        </div>
      )}

      {courses.map((course) => {
        const isEnrolled = enrolledCourseIds.includes(course.id.trim().toUpperCase())
        const difficultyColor = {
          Beginner: "bg-green-100 text-green-800",
          Intermediate: "bg-yellow-100 text-yellow-800",
          Advanced: "bg-red-100 text-red-800",
        }[course.difficulty]

        return (
          <div key={course.id} className="bg-white rounded-lg p-6 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-slate-800 mb-2">{course.title}</h3>
                <p className="text-slate-600 text-sm mb-3">{course.description}</p>

                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full">Year {course.year}</span>
                  <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full">{course.term}</span>
                  <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                    {course.credits} Credits
                  </span>
                  <span className={`text-xs px-3 py-1 rounded-full ${difficultyColor}`}>{course.difficulty}</span>
                </div>
              </div>

              <button
                onClick={() => handleEnroll(course)}
                className={`px-6 py-2 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                  isEnrolled ? "bg-red-600 hover:bg-red-700 text-white" : "bg-blue-600 hover:bg-blue-700 text-white"
                }`}
              >
                {isEnrolled ? "Unenroll" : "Enroll"}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

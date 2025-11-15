"use client"

import { useRouter } from "next/navigation"
import Header from "@/components/header"
import CourseList from "@/components/course-list"
import { useStudent } from "@/components/student-context"

export default function CourseCatalog() {
  const router = useRouter()
  const { isLoggedIn } = useStudent()

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      {isLoggedIn && (
        <div className="max-w-6xl mx-auto px-6 pt-6">
          <button
            onClick={() => router.push("/")}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors mb-4"
          >
            ← Back to Home
          </button>
        </div>
      )}
      <CourseList referenceOnly={true} />
    </div>
  )
}

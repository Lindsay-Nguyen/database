"use client"

import { useState, useMemo, useEffect } from "react"
import Header from "@/components/header"
import SearchFilters from "@/components/search-filters"
import CourseResults from "@/components/course-results"
import { useStudent } from "@/components/student-context"
import { useRouter } from "next/navigation"

export default function SearchPage() {
  const [year, setYear] = useState<string>("")
  const [term, setTerm] = useState<string>("")
  const { isLoggedIn } = useStudent()
  const router = useRouter()

  // Redirect to home if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/")
    }
  }, [isLoggedIn, router])

  // Sample course data with year and term
  const allCourses = [
    {
      id: "CS101",
      title: "Introduction to Computer Science",
      description: "Learn the basics of computer science",
      year: "1",
      term: "Fall",
      credits: 3,
      difficulty: "Beginner",
    },
    {
      id: "CS102",
      title: "Data Structures",
      description: "Master fundamental data structures",
      year: "1",
      term: "Spring",
      credits: 4,
      difficulty: "Intermediate",
    },
    {
      id: "CS201",
      title: "Algorithms",
      description: "Advanced algorithmic problem solving",
      year: "2",
      term: "Fall",
      credits: 4,
      difficulty: "Advanced",
    },
    {
      id: "CS202",
      title: "Database Systems",
      description: "Design and manage relational databases",
      year: "2",
      term: "Spring",
      credits: 3,
      difficulty: "Intermediate",
    },
    {
      id: "CS301",
      title: "Software Engineering",
      description: "Build large-scale software systems",
      year: "3",
      term: "Fall",
      credits: 4,
      difficulty: "Advanced",
    },
    {
      id: "CS302",
      title: "Web Development",
      description: "Create modern web applications",
      year: "3",
      term: "Spring",
      credits: 3,
      difficulty: "Intermediate",
    },
    {
      id: "CS401",
      title: "Machine Learning",
      description: "Introduction to ML algorithms",
      year: "4",
      term: "Fall",
      credits: 4,
      difficulty: "Advanced",
    },
    {
      id: "CS402",
      title: "Cloud Computing",
      description: "Deploy applications on cloud platforms",
      year: "4",
      term: "Spring",
      credits: 3,
      difficulty: "Advanced",
    },
  ]

  // Filter courses based on year and term
  const filteredCourses = useMemo(() => {
    return allCourses.filter((course) => {
      const yearMatch = !year || course.year === year
      const termMatch = !term || course.term === term
      return yearMatch && termMatch
    })
  }, [year, term])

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

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      <div className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-bold text-slate-800 mb-8">Search and Enroll in Courses</h1>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters */}
          <SearchFilters year={year} setYear={setYear} term={term} setTerm={setTerm} />

          {/* Results */}
          <div className="lg:col-span-3">
            <CourseResults courses={filteredCourses} />
          </div>
        </div>
      </div>
    </div>
  )
}

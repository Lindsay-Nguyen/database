"use client"

import { BookOpen } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useStudent } from "./student-context"

export default function Header() {
  const { isLoggedIn, logout } = useStudent()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 rounded-lg p-2">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold text-black">EnrollNow</span>
        </div>

        {/* Navigation */}
        <nav className="flex items-center gap-4">
          <Link
            href="/"
            className="text-slate-700 hover:text-blue-600 font-medium transition-colors px-3 py-2"
          >
            Home
          </Link>
          {isLoggedIn ? (
            <>
              <Link
                href="/account"
                className="text-slate-700 hover:text-blue-600 font-medium transition-colors px-3 py-2"
              >
                My Account
              </Link>
              <Link
                href="/completed-courses"
                className="bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition-colors px-4 py-2 rounded-lg"
              >
                View My Completed Courses
              </Link>
            </>
          ) : null}
        </nav>

        {isLoggedIn ? (
          <button
            onClick={handleLogout}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            Logout
          </button>
        ) : null}
      </div>
    </header>
  )
}

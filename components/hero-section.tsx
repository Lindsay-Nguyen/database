"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import SignUpModal from "./signup-modal"
import LoginModal from "./login-modal"
import { useStudent } from "./student-context"

export default function HeroSection() {
  const [signUpOpen, setSignUpOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const router = useRouter()
  const { isLoggedIn } = useStudent()

  return (
    <>
      <div className="min-h-screen flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl border-4 border-slate-800 rounded-3xl bg-white p-12 shadow-lg">
          <div className="text-center space-y-8">
            {/* Heading */}
            <h1 className="text-5xl font-bold text-black">Welcome to EnrollNow!</h1>

            {/* Primary Buttons */}
            <div className="flex flex-col gap-4 pt-4">
              <button
                onClick={() => router.push("/catalog")}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-semibold text-lg transition-colors shadow-md hover:shadow-lg"
              >
                Browse Course Catalog
              </button>
            </div>

            {/* Secondary Buttons - Only show when not logged in */}
            {!isLoggedIn && (
              <div className="flex gap-4 justify-center pt-4">
                <button
                  onClick={() => setLoginOpen(true)}
                  className="border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-8 py-2 rounded-full font-semibold transition-colors"
                >
                  Login
                </button>
                <button
                  onClick={() => setSignUpOpen(true)}
                  className="border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-8 py-2 rounded-full font-semibold transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <SignUpModal open={signUpOpen} onOpenChange={setSignUpOpen} />
      <LoginModal open={loginOpen} onOpenChange={setLoginOpen} />
    </>
  )
}

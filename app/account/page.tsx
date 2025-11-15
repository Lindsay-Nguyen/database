"use client"

import { useEffect, useState, useMemo } from "react"
import Header from "@/components/header"
import { useStudent } from "@/components/student-context"
import { useRouter } from "next/navigation"

interface StudentInfo {
  id: string
  name: string
  email: string | null
}

interface DuePayment {
  paymentid: number
  amount: number
  due_date: string
  paid_date: string | null
  status: string
  description: string | null
}

interface Course {
  courseid: string
  title: string
  credits: number | null
  dept: string | null
  year: number
  term: string
  startdate: string
  enddate: string
  instructor: string | null
  capacity: number | null
  room: string | null
  schedule: string | null
  }

interface AmountDueInfo {
  total: number
  status: string
}

export default function AccountPage() {
  const { isLoggedIn, studentId } = useStudent()
  const router = useRouter()
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null)
  const [duePayments, setDuePayments] = useState<DuePayment[]>([])
  const [amountDue, setAmountDue] = useState<AmountDueInfo | null>(null)
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tuition, setTuition] = useState<{ total: number; courseCount: number } | null>(null)
  const [paying, setPaying] = useState(false)
  const [payMessage, setPayMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [balance, setBalance] = useState<number | null>(null)
  
  // Course search/filter state (removed from UI but keeping state for potential future use)
  const [showCourseSearch] = useState(false)
  const [year, setYear] = useState<string>("")
  const [term, setTerm] = useState<string>("")
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([])
  const [coursesLoading, setCoursesLoading] = useState(false)
  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set())
  const [selectedEnrollmentIds, setSelectedEnrollmentIds] = useState<number[]>([])
  const [enrolling, setEnrolling] = useState(false)
  const [enrollMessage, setEnrollMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [dropping, setDropping] = useState(false)

  const refreshAccountData = (skipPaymentCreation = false) => {
    fetchStudentInfo(skipPaymentCreation)
    fetchTuition()
    fetchBalance()
  }

  useEffect(() => {
    if (isLoggedIn && studentId) {
      const fromPayment = sessionStorage.getItem("from-payment-confirmation") === "true"
      if (fromPayment) {
        sessionStorage.removeItem("from-payment-confirmation")
      }
      refreshAccountData(fromPayment)
    }
  }, [isLoggedIn, studentId])

  // Refresh data when user returns to the page (e.g., from payment confirmation)
  useEffect(() => {
    const handleFocus = () => {
      if (isLoggedIn && studentId) {
        const fromPayment = sessionStorage.getItem("from-payment-confirmation") === "true"
        if (fromPayment) {
          sessionStorage.removeItem("from-payment-confirmation")
        }
        refreshAccountData(fromPayment)
      }
    }

    // Refresh when window gains focus (user returns to tab/window)
    window.addEventListener('focus', handleFocus)
    
    // Also refresh on visibility change (tab becomes visible)
    const handleVisibilityChange = () => {
      if (!document.hidden && isLoggedIn && studentId) {
        const fromPayment = sessionStorage.getItem("from-payment-confirmation") === "true"
        if (fromPayment) {
          sessionStorage.removeItem("from-payment-confirmation")
        }
        refreshAccountData(fromPayment)
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [isLoggedIn, studentId])


  const fetchBalance = async () => {
    try {
      const response = await fetch(`/api/balance?studentId=${studentId}`)
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("Balance API error:", errorData)
        throw new Error(errorData.message || "Failed to fetch balance")
      }
      const data = await response.json()
      setBalance(data.balance)
    } catch (err) {
      console.error("Error fetching balance:", err)
      // Set balance to null on error, but don't break the page
      setBalance(null)
    }
  }

  const fetchTuition = async () => {
    try {
      // Add cache-busting parameter to ensure fresh data
      const cacheBuster = Date.now()
      const response = await fetch(`/api/tuition?studentId=${studentId}&_t=${cacheBuster}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        }
      })
      if (!response.ok) {
        throw new Error("Failed to fetch tuition")
      }
      const data = await response.json()
      console.log("Tuition response:", data)
      setTuition({ total: data.total, courseCount: data.courseCount })
      if (data.amountDue) {
        setAmountDue({
          total: Number(data.amountDue.total ?? data.total ?? 0),
          status: data.amountDue.status ?? "unpaid",
        })
      } else if (data.total !== undefined) {
        setAmountDue(prev => prev ? { ...prev, total: Number(data.total ?? 0) } : null)
      }
    } catch (err) {
      console.error("Error fetching tuition:", err)
    }
  }

  const fetchStudentInfo = async (skipPaymentCreation = false) => {
    try {
      setLoading(true)
      
      // Only create/update payment records if not skipping (skip after payment to avoid recreating)
      if (!skipPaymentCreation) {
        try {
          const paymentResponse = await fetch("/api/create-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studentId }),
          })
          const paymentData = await paymentResponse.json()
          console.log("Payment creation response:", paymentData)
        } catch (err) {
          console.error("Error creating payment record:", err)
          // Continue even if payment creation fails
        }
      }
      
      // Add cache-busting parameter to ensure fresh data
      const cacheBuster = Date.now()
      const response = await fetch(`/api/student-info?studentId=${studentId}&_t=${cacheBuster}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
        }
      })
      
      // Only show error if status is NOT 200
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Failed to fetch student information" }))
        throw new Error(errorData.message || `Failed to fetch student information (${response.status})`)
      }

      const data = await response.json()
      
      // Handle response format: student, enrollments, amountDue
      setStudentInfo(data.student ? {
        id: String(data.student.studentid ?? data.student.id ?? studentId),
        name: data.student.name ?? data.student.studentid ?? studentId,
        email: data.student.email ?? null,
      } : null)
      
      setDuePayments([]) // Clear due payments (not used in new format)
      
      // Store enrollments from the response (handle both camelCase and snake_case)
      const enrollments = Array.isArray(data.enrollments) ? data.enrollments : []
      setEnrolledCourses(enrollments.map((e: any) => ({
        enrollmentid: e.enrollmentId ?? e.enrollmentid,
        enrollmentId: e.enrollmentId ?? e.enrollmentid,
        courseid: e.courseId ?? e.courseid,
        courseId: e.courseId ?? e.courseid,
        title: e.title,
        credits: e.credits,
        enrollment_date: e.enrollmentDate ?? e.enrollment_date,
        enrollmentDate: e.enrollmentDate ?? e.enrollment_date,
        ispaid: e.isPaid ?? e.ispaid ?? false,
        isPaid: e.isPaid ?? e.ispaid ?? false,
      })))
      setSelectedEnrollmentIds([]) // Clear selections after reload
      
      // Use amountDue from response (get latest row status)
      if (typeof data.amountDue === "number") {
        // If status is provided, use it; otherwise infer from amount
        const status = data.amountDueStatus || (data.amountDue > 0 ? "unpaid" : "paid")
        setAmountDue({
          total: data.amountDue,
          status: status,
        })
      } else {
        setAmountDue({
          total: 0,
          status: data.amountDueStatus || "paid",
        })
      }
      setError(null)
    } catch (err) {
      console.error("Error fetching student info:", err)
      const errorMessage = err instanceof Error ? err.message : String(err)
      setError(`Failed to load account information: ${errorMessage}`)
      setAmountDue(null)
      // Still set empty enrollments so UI doesn't break
      setEnrolledCourses([])
    } finally {
      setLoading(false)
    }
  }

  const fetchFilteredCourses = async () => {
    try {
      setCoursesLoading(true)
      const params = new URLSearchParams()
      if (year) params.append("year", year)
      if (term) params.append("term", term)

      const response = await fetch(`/api/courses-filter?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error("Failed to fetch courses")
      }

      const data = await response.json()
      setFilteredCourses(data)
    } catch (err) {
      console.error("Error fetching courses:", err)
    } finally {
      setCoursesLoading(false)
    }
  }

  useEffect(() => {
    if (showCourseSearch) {
      fetchFilteredCourses()
      // Clear selections when filters change
      setSelectedCourses(new Set())
      setEnrollMessage(null)
    }
  }, [year, term, showCourseSearch])

  const handleCourseToggle = (courseId: string) => {
    setSelectedCourses((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(courseId)) {
        newSet.delete(courseId)
      } else {
        newSet.add(courseId)
      }
      return newSet
    })
    setEnrollMessage(null)
  }

  const toggleSelected = (enrollmentId: number, isPaid: boolean) => {
    // Don't allow selection of paid courses
    if (isPaid) return
    
    setSelectedEnrollmentIds((prev) => {
      if (prev.includes(enrollmentId)) {
        return prev.filter((id) => id !== enrollmentId)
      } else {
        return [...prev, enrollmentId]
      }
    })
  }

  const dropSelected = async () => {
    // Filter out paid courses before sending request
    const allowedToDrop = enrolledCourses.filter(
      (c) => !c.ispaid && selectedEnrollmentIds.includes(Number(c.enrollmentid ?? c.enrollmentId ?? 0))
    )

    if (allowedToDrop.length === 0) {
      setError("No selectable courses to drop. Paid courses cannot be dropped.")
      return
    }

    if (!studentId) {
      setError("Student ID not found. Please log in again.")
      return
    }

    // Get enrollment IDs for courses that can be dropped
    const enrollmentIds = allowedToDrop.map((c) => Number(c.enrollmentid ?? c.enrollmentId ?? 0))

    setDropping(true)
    setError(null)

    try {
      const res = await fetch("/api/drop-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: studentId.trim(),
          enrollmentIds: enrollmentIds,
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to drop courses")
      }

      // Success → reload enrollments (trigger will update amount_due automatically)
      await fetchStudentInfo()
      setSelectedEnrollmentIds([])
      setError(null)
      
      // Show success message if available
      if (data.message) {
        console.log("✅", data.message, `(${data.droppedCount || 0} courses dropped)`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error dropping courses")
      console.error(err)
    } finally {
      setDropping(false)
    }
  }

  const handleEnroll = async () => {
    if (selectedCourses.size === 0) {
      setEnrollMessage({ type: 'error', text: 'Please select at least one course to enroll' })
      return
    }

    if (!studentId) {
      setEnrollMessage({ type: 'error', text: 'Student ID not found' })
      return
    }

    setEnrolling(true)
    setEnrollMessage(null)

    try {
      const response = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          courseIds: Array.from(selectedCourses),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || "Failed to enroll")
      }

      // Success → reload enrollments to show newly enrolled courses
      await fetchStudentInfo()
      setSelectedCourses(new Set())
      
      // Build detailed message
      let message = ""
      if (data.enrolledCourses.length > 0) {
        message = `Successfully enrolled in ${data.enrolledCourses.length} course(s)!`
      }
      
      if (data.errors && data.errors.length > 0) {
        const errorDetails = data.errors.map((err: any) => {
          if (err.missingPrerequisites) {
            return `${err.courseId}: Missing prerequisites - ${err.missingPrerequisites.map((p: any) => p.title || p.id).join(", ")}`
          }
          return `${err.courseId}: ${err.message}`
        }).join("\n")
        
        if (data.enrolledCourses.length > 0) {
          message += `\n\n${data.errors.length} course(s) could not be enrolled:\n${errorDetails}`
        } else {
          message = `Could not enroll in course(s):\n${errorDetails}`
        }
      }
      
      setEnrollMessage({ 
        type: data.enrolledCourses.length > 0 ? 'success' : 'error', 
        text: message
      })
      
      console.log("✅ Enrollment result:", data)
    } catch (err) {
      console.error("Error enrolling:", err)
      setEnrollMessage({ 
        type: 'error', 
        text: err instanceof Error ? err.message : "Failed to enroll in courses" 
      })
    } finally {
      setEnrolling(false)
    }
  }

  const totalDueAmount = useMemo(() => {
    return duePayments.reduce((sum, payment) => sum + Number(payment.amount), 0)
  }, [duePayments])

  const amountDueTotal = useMemo(() => {
    if (amountDue) {
      // If status is 'paid', show $0.00 in UI (regardless of database total_due value for history)
      if (amountDue.status === 'paid') {
        return 0
      }
      return amountDue.total
    }
    return totalDueAmount
  }, [amountDue, totalDueAmount])

  // Calculate tuition based on enrolled courses if no payment records exist
  // Only show calculated tuition if there are no due payments
  const calculatedTuition = useMemo(() => {
    // Only show calculated tuition if there are no pending payments and status is not 'paid'
    if (duePayments.length === 0 && enrolledCourses.length > 0 && amountDue?.status !== 'paid') {
      // First try to use tuition API result (including 0 totals)
      if (tuition && tuition.total !== null && tuition.total !== undefined) {
        return Number(tuition.total) > 0 ? Number(tuition.total) : 0
      }
      // If tuition API didn't return a value, calculate manually from enrolled courses
      const totalCredits = enrolledCourses.reduce((sum, course) => {
        const credits = course.credits || 3 // Default to 3 credits if null
        return sum + credits
      }, 0)
      const calculated = totalCredits * 250 // $250 per credit
      return calculated > 0 ? calculated : 0
    }
    return 0
  }, [tuition, duePayments, enrolledCourses, amountDue])

  const displayTotalDue = amountDueTotal > 0 ? amountDueTotal : calculatedTuition

  const handlePayTuition = async () => {
    const amountToPay = amountDueTotal > 0 ? amountDueTotal : calculatedTuition
    if (amountToPay === 0 || !studentId) {
      setPayMessage({ type: 'error', text: 'No payments due' })
      return
    }

    setPaying(true)
    setPayMessage(null)

    try {
      const response = await fetch("/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
        }),
      })

      // Check if response is JSON
      const contentType = response.headers.get("content-type")
      let data
      
      if (contentType && contentType.includes("application/json")) {
        data = await response.json()
      } else {
        // If not JSON, read as text to see what the error is
        const text = await response.text()
        console.error("Non-JSON response:", text)
        throw new Error(`Server error: ${response.status} ${response.statusText}`)
      }

      if (!response.ok) {
        const errorMsg = data.details 
          ? `${data.message}\n\nDetails: ${data.details}` 
          : data.message || "Failed to process payment"
        throw new Error(errorMsg)
      }

      // 🔥 Update front-end immediately after successful payment
      if (data.success) {
        // Reset UI to show $0.00 and "Paid in full"
        setAmountDue({
          total: 0, // setTotalDue(0)
          status: "Paid in full", // setStatus("Paid in full")
        })
        // Clear due payments since they're now paid
        setDuePayments([])
        // Clear enrolled courses since they've been moved to completed_courses and deleted from enrollment
        setEnrolledCourses([])
      } else {
        // Show error message if payment failed
        const errorMsg = data.message || data.error || "Failed to process payment"
        setPayMessage({ type: 'error', text: errorMsg })
        setPaying(false)
        return
      }

      // Immediately refresh student info and balance to update total due
      // This will reload enrolled courses (which will be empty after deletion)
      // and update all UI state
      await Promise.all([
        fetchStudentInfo(true),
        fetchBalance(),
        fetchTuition()
      ])

      // Dispatch custom event to refresh completed courses list (if other components are listening)
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("refreshCompletedCourses"))
      }

      // Get the new balance for the confirmation page
      let newBalance =
        data.balance !== undefined && data.balance !== null
          ? Number(data.balance)
          : null
      if (newBalance === null) {
        const balanceResponse = await fetch(`/api/balance?studentId=${studentId}`)
        if (balanceResponse.ok) {
          const balanceData = await balanceResponse.json()
          newBalance = balanceData.balance
        }
      }

      // Redirect to payment confirmation page with payment details
      const appliedAmount =
        data.applied !== undefined ? Number(data.applied) : amountToPay
      const params = new URLSearchParams({
        amount: appliedAmount.toFixed(2),
      })
      
      // Add new balance if available
      if (newBalance !== null) {
        params.append('newBalance', newBalance.toString())
      }
      
      if (data.paymentId) {
        params.append('paymentId', String(data.paymentId))
      } else if (data.payment?.paymentid) {
        params.append('paymentId', String(data.payment.paymentid))
      }
      
      // Reset paying state before redirect
      setPaying(false)

      if (typeof window !== "undefined") {
        sessionStorage.setItem("from-payment-confirmation", "true")
      }
      
      // Redirect to confirmation page
      router.push(`/payment-confirmation?${params.toString()}`)
    } catch (err) {
      console.error("Error paying tuition:", err)
      setPayMessage({ 
        type: 'error', 
        text: err instanceof Error ? err.message : "Failed to process payment" 
      })
      setPaying(false)
    }

  }

  // Redirect to home if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      router.push("/")
    }
  }, [isLoggedIn, router])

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
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-slate-600">Loading account information...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Student Information */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          {studentInfo && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-slate-600">
                  <span className="font-semibold">Student ID:</span> {studentInfo.id}
                </p>
                <p className="text-slate-600">
                  <span className="font-semibold">Name:</span> {studentInfo.name || "Not provided"}
                </p>
                {studentInfo.email && (
                  <p className="text-slate-600">
                    <span className="font-semibold">Email:</span> {studentInfo.email}
                  </p>
                )}
                {balance !== null && (
                  <p className="text-slate-600">
                    <span className="font-semibold">Account Balance:</span>{" "}
                    <span className={`font-bold ${balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                      ${balance.toFixed(2)}
                    </span>
                  </p>
                )}
              </div>
              
              {/* View Completed Courses and Paid Courses Buttons */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <button
                  onClick={() => router.push("/completed-courses")}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                >
                  View Completed Courses
                </button>
                <button
                  onClick={() => router.push("/my-paid-courses")}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
                >
                  View Paid Courses
                </button>
              </div>
            </div>
          )}
          </div>

        {/* Current Enrollments Section */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-800">Current Enrollments</h2>
            {enrolledCourses.length > 0 && (
            <button
              onClick={dropSelected}
                disabled={dropping || selectedEnrollmentIds.length === 0}
              className={`px-4 py-2 rounded-lg font-semibold text-white transition-colors ${
                  selectedEnrollmentIds.length === 0 || dropping
                    ? "bg-slate-300 cursor-not-allowed"
                    : "bg-rose-500 hover:bg-rose-600"
              }`}
            >
                {dropping ? "Dropping..." : "Drop Selected"}
            </button>
            )}
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">
              {error}
            </div>
          )}

          {enrolledCourses.length === 0 ? (
            <p className="text-slate-600">You have no active enrollments.</p>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-sm text-slate-500">
                  <th className="py-3">Drop?</th>
                  <th className="py-3">Course</th>
                  <th className="py-3">Course ID</th>
                  <th className="py-3">Credits</th>
                  <th className="py-3">Enrolled On</th>
                </tr>
              </thead>
              <tbody>
                  {enrolledCourses.map((enrollment) => {
                    const enrollmentId = Number(enrollment.enrollmentid ?? enrollment.enrollmentId ?? 0)
                    const isPaid = Boolean(enrollment.ispaid ?? enrollment.isPaid ?? false)
                    return (
                    <tr key={enrollmentId} className={`border-b text-sm text-slate-700 ${isPaid ? "bg-green-50" : ""}`}>
                      <td className="py-3">
                        <input
                          type="checkbox"
                          disabled={isPaid}
                          checked={selectedEnrollmentIds.includes(enrollmentId)}
                          onChange={() => toggleSelected(enrollmentId, isPaid)}
                          className={`w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 ${
                            isPaid ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                          }`}
                        />
                      </td>
                      <td className="py-3">
                        <div className="font-semibold text-slate-900">
                          {enrollment.title || `Course ${enrollment.courseid || enrollment.courseId}`}
                          {isPaid && (
                            <span className="text-green-600 text-sm ml-2 font-normal">(PAID)</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 text-slate-600">
                        {enrollment.courseid || enrollment.courseId || "—"}
                      </td>
                      <td className="py-3">{enrollment.credits ?? "—"}</td>
                      <td className="py-3">
                        {enrollment.enrollment_date || enrollment.enrollmentDate
                          ? new Date(enrollment.enrollment_date || enrollment.enrollmentDate).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
          )}
          {enrolledCourses.length > 0 && (
          <div className="mt-4 text-sm text-slate-500">
              Selected courses: <span className="font-semibold text-slate-900">{selectedEnrollmentIds.length}</span>
            </div>
          )}
        </div>

        {/* Course Search/Filter Section */}
        {false && showCourseSearch && (
          <div className="bg-white rounded-lg shadow-md p-8 mb-8">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Search Courses by Year and Term</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Year</label>
                <select
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">All Years</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Term</label>
                <select
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">All Terms</option>
                  <option value="Spring">Spring</option>
                  <option value="Fall">Fall</option>
                  <option value="Summer">Summer</option>
                </select>
              </div>
            </div>

            {coursesLoading ? (
              <p className="text-slate-600">Loading courses...</p>
            ) : filteredCourses.length > 0 ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-800">
                  Filtered Courses ({filteredCourses.length})
                  {(year || term) && (
                    <span className="text-sm font-normal text-slate-600 ml-2">
                      {year && `Year: ${year}`} {year && term && " • "} {term && `Term: ${term}`}
                    </span>
                  )}
                </h3>
                {filteredCourses.map((course, index) => {
                  const isSelected = selectedCourses.has(course.courseid)
                  return (
                    <div 
                      key={`${course.courseid}-${index}`} 
                      className={`border-l-4 ${isSelected ? 'border-blue-600 bg-blue-50' : 'border-green-600 bg-slate-50'} p-4 rounded transition-colors`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleCourseToggle(course.courseid)}
                          className="mt-1 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                        />
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h4 className="font-bold text-slate-800 mb-1">{course.title}</h4>
                              <p className="text-sm text-slate-600">Course ID: {course.courseid}</p>
                            </div>
                            <div className="text-right">
                              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-semibold">
                                {course.year} {course.term}
                              </span>
                            </div>
                          </div>
                    
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                            {course.credits && (
                              <div>
                                <span className="text-xs text-slate-600">Credits:</span>
                                <span className="text-xs font-semibold text-slate-800 ml-1">{course.credits}</span>
                              </div>
                            )}
                            {course.dept && (
                              <div>
                                <span className="text-xs text-slate-600">Dept:</span>
                                <span className="text-xs font-semibold text-slate-800 ml-1">{course.dept}</span>
                              </div>
                            )}
                            {course.instructor && (
                              <div>
                                <span className="text-xs text-slate-600">Instructor:</span>
                                <span className="text-xs font-semibold text-slate-800 ml-1">{course.instructor}</span>
                              </div>
                            )}
                            {course.capacity && (
                              <div>
                                <span className="text-xs text-slate-600">Capacity:</span>
                                <span className="text-xs font-semibold text-slate-800 ml-1">{course.capacity}</span>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mt-3 text-xs">
                            {course.room && (
                              <div>
                                <span className="text-slate-600">Room:</span>
                                <span className="font-semibold text-slate-800 ml-1">{course.room}</span>
                              </div>
                            )}
                            {course.schedule && (
                              <div>
                                <span className="text-slate-600">Schedule:</span>
                                <span className="font-semibold text-slate-800 ml-1">{course.schedule}</span>
                              </div>
                            )}
                            {course.startdate && course.enddate && (
                              <div>
                                <span className="text-slate-600">Dates:</span>
                                <span className="font-semibold text-slate-800 ml-1">
                                  {new Date(course.startdate).toLocaleDateString()} - {new Date(course.enddate).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
                
                {/* Enroll Button */}
                {filteredCourses.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-200">
                    {enrollMessage && (
                      <div className={`mb-4 p-3 rounded-lg whitespace-pre-line ${
                        enrollMessage?.type === 'success' 
                          ? 'bg-green-50 text-green-700 border border-green-200' 
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {enrollMessage?.text}
                      </div>
                    )}
                    <button
                      onClick={handleEnroll}
                      disabled={enrolling || selectedCourses.size === 0}
                      className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                        enrolling || selectedCourses.size === 0
                          ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                          : 'bg-green-600 hover:bg-green-700 text-white'
                      }`}
                    >
                      {enrolling 
                        ? 'Enrolling...' 
                        : `Enroll in Selected Course${selectedCourses.size !== 1 ? 's' : ''} (${selectedCourses.size})`
                      }
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-slate-600">
                {year || term 
                  ? "No courses found for the selected filters. Try adjusting your selection."
                  : "Please select a year and/or term to filter courses."}
              </p>
          )}
        </div>
        )}

        {/* Payment Summary */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Payment Summary</h2>

          {duePayments.length > 0 && (
            <div className="space-y-4 mb-6">
              {duePayments.map((payment) => (
                <div
                  key={payment.paymentid}
                  className={`border-l-4 p-4 rounded ${
                    payment.status === "overdue"
                      ? "border-red-600 bg-red-50"
                      : "border-yellow-600 bg-yellow-50"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-lg font-semibold text-slate-800">
                        ${Number(payment.amount).toFixed(2)}
                      </p>
                      {payment.description && (
                        <p className="text-sm text-slate-600">{payment.description}</p>
                      )}
                    </div>
                    <span
                      className={`px-3 py-1 rounded text-xs font-semibold ${
                        payment.status === "overdue"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {payment.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-2">
                    Due Date: {new Date(payment.due_date).toLocaleDateString()}
                  </p>
                  </div>
                ))}
              </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex justify-between items-center">
                <p className="text-slate-800 font-semibold">
                Total Due:{" "}
                <span className={displayTotalDue > 0 ? "text-red-600" : "text-green-600"}>
                  ${displayTotalDue.toFixed(2)}
                </span>
              </p>
              <button
                onClick={handlePayTuition}
                disabled={paying || (displayTotalDue === 0)}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed text-white font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                {paying ? "Processing..." : "Pay Now"}
              </button>
            </div>
            {payMessage && (
              <div
                className={`mt-4 p-4 rounded-lg ${
                  payMessage.type === "success"
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {payMessage.text}
              </div>
            )}
            {displayTotalDue === 0 && (
              <p className="mt-3 text-sm text-slate-600">All payments are up to date.</p>
            )}
            {amountDue && (
              <p className="mt-2 text-xs text-slate-500">
                Status: {amountDue.status === "paid" ? "Paid in full" : "Payment required"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Header from "@/components/header"
import { useStudent } from "@/components/student-context"

export default function PaymentConfirmationPage() {
  const { isLoggedIn, studentId } = useStudent()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [paymentDetails, setPaymentDetails] = useState<{
    amount: number
    paymentId?: string
    newBalance?: number
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // mark that this page was visited so account refreshes without recreating payments
    if (typeof window !== "undefined") {
      sessionStorage.setItem("from-payment-confirmation", "true")
    }
  }, [])

  const fetchLatestPayment = async () => {
    if (!studentId) {
      setLoading(false)
      return
    }

    try {
      // Fetch student info to get latest payment
      const response = await fetch(`/api/student-info?studentId=${studentId}`)
      if (response.ok) {
        const data = await response.json()
        // Get the most recent paid payment
        const paidPayments = (data.payments || []).filter(
          (p: any) => p.status === "paid"
        )
        if (paidPayments.length > 0) {
          const latestPayment = paidPayments[paidPayments.length - 1]
          setPaymentDetails({
            amount: parseFloat(latestPayment.amount),
            paymentId: latestPayment.paymentid,
          })
        }
      }
    } catch (err) {
      console.error("Error fetching payment details:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false)
      return
    }

    // Get payment details from URL params or fetch from API
    const amount = searchParams.get("amount")
    const paymentId = searchParams.get("paymentId")
    const newBalance = searchParams.get("newBalance")

    if (amount) {
      setPaymentDetails({
        amount: parseFloat(amount),
        paymentId: paymentId || undefined,
        newBalance: newBalance ? parseFloat(newBalance) : undefined,
      })
      setLoading(false)
    } else {
      // If no params, try to fetch latest payment info
      fetchLatestPayment()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, searchParams])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Header />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-slate-600">Loading payment confirmation...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white rounded-lg shadow-lg p-8">
          {/* Success Icon */}
          <div className="text-center mb-8">
            <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-12 h-12 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">
              Payment Successfully Processed!
            </h1>
            <p className="text-slate-600">
              Your payment has been recorded and your account has been updated.
            </p>
          </div>

          {/* Payment Details */}
          <div className="bg-slate-50 rounded-lg p-6 mb-8">
            <h2 className="text-xl font-semibold text-slate-800 mb-4">
              Payment Details
            </h2>
            <div className="space-y-3">
              {paymentDetails?.paymentId && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Payment ID:</span>
                  <span className="font-semibold text-slate-800">
                    {paymentDetails.paymentId}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Amount Paid:</span>
                <span className="font-bold text-green-600 text-lg">
                  ${paymentDetails?.amount.toFixed(2) || "0.00"}
                </span>
              </div>
              {paymentDetails?.newBalance !== undefined && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Remaining Balance:</span>
                  <span className="font-semibold text-slate-800">
                    ${paymentDetails.newBalance.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Payment Date:</span>
                <span className="font-semibold text-slate-800">
                  {new Date().toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Email Receipt Notice */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
            <p className="text-blue-800 text-sm">
              <strong>📧 Email Receipt:</strong> A receipt has been sent to your
              registered email address. Please keep it for your records.
            </p>
          </div>

          {/* Navigation Button */}
          <div className="mt-8 pt-6 border-t border-slate-200 text-center">
            <button
              onClick={() => router.push("/account")}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              Go to My Account
            </button>
            <p className="text-xs text-slate-500 text-center mt-4">
              <strong>Security Notice:</strong> This page confirms your payment
              was processed. You cannot accidentally pay again from this page.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}


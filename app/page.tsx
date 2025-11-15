"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/header";
import HeroSection from "@/components/hero-section";
import { useStudent } from "@/components/student-context";

interface FilteredCourse {
  courseid: string;
  title: string;
  credits: number | null;
  dept: string | null;
  instructor: string | null;
  capacity: number | null;
  room: string | null;
  schedule: string | null;
  year: number;
  term: string;
  startdate: string;
  enddate: string;
}
interface CompletedLookup {
  [courseId: string]: boolean;
}

export default function Home() {
  const { isLoggedIn, studentId, fetchEnrolledCourses } = useStudent();
  const router = useRouter();
  const [year, setYear] = useState("");
  const [term, setTerm] = useState("");
  const [dept, setDept] = useState("");
  const [departments, setDepartments] = useState<string[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<FilteredCourse[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [selectedCourses, setSelectedCourses] = useState<Set<string>>(new Set());
  const [enrolling, setEnrolling] = useState(false);
  const [enrollingCourseId, setEnrollingCourseId] = useState<string | null>(null);
  const [enrollMessage, setEnrollMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [courseEnrollMessages, setCourseEnrollMessages] = useState<Map<string, { type: "success" | "error"; text: string }>>(new Map());
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<string>>(new Set());
  const [completedCourseIds, setCompletedCourseIds] = useState<CompletedLookup>({});

  // Fetch enrolled + completed courses
  useEffect(() => {
    async function loadStudentProfile() {
      if (!isLoggedIn || !studentId) return;

      try {
        const response = await fetch(`/api/student-info?studentId=${studentId}`);
        if (response.ok) {
          const data = await response.json();
          const enrolledIds = new Set<string>(
            (data.enrolledCourses || [])
              .map((c: any) => c.courseid || c.title)
              .filter((id: any) => id)
          );
          setEnrolledCourseIds(enrolledIds);

          const completedLookup: CompletedLookup = {};
          if (data.completedCourses) {
            for (const course of data.completedCourses) {
              if (course.courseid) {
                completedLookup[String(course.courseid).trim().toUpperCase()] = true;
              }
            }
          }
          setCompletedCourseIds(completedLookup);
        }
      } catch (err) {
        console.error("Error fetching enrolled courses:", err);
      }
    }

    if (isLoggedIn && studentId) {
      loadStudentProfile();
    }
  }, [isLoggedIn, studentId]);

  // Fetch department list
  useEffect(() => {
    let isCancelled = false;
    async function loadDepartments() {
      try {
        const response = await fetch("/api/departments", {
          cache: "no-store",
          headers: { "Cache-Control": "no-cache" },
        });
        if (!response.ok) throw new Error("Failed to fetch departments");

        const data = await response.json();
        const values: string[] = Array.isArray(data?.departments)
          ? data.departments.filter((value: unknown): value is string => typeof value === "string")
          : [];

        if (!isCancelled) {
          const normalized = values.map((value) => value.trim().toUpperCase()).filter(Boolean);
          setDepartments(Array.from(new Set(normalized)).sort());
        }
      } catch (err) {
        console.error("Error fetching departments:", err);
        if (!isCancelled) setDepartments([]);
      }
    }
    loadDepartments();
    return () => {
      isCancelled = true;
    };
  }, [isLoggedIn, studentId]);

  async function fetchFilteredCourses() {
    setCoursesLoading(true);
    try {
      const params = new URLSearchParams();
      if (year) params.append("year", year);
      if (term) params.append("term", term);
      if (dept) params.append("dept", dept);
      if (isLoggedIn && studentId) params.append("studentId", studentId);

      const response = await fetch(`/api/courses-filter?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch courses");
      const data = await response.json();
      setFilteredCourses(data);
    } catch (err) {
      console.error("Error fetching filtered courses:", err);
      setFilteredCourses([]);
    } finally {
      setCoursesLoading(false);
    }
  }

  function handleCourseToggle(courseId: string) {
    const newSelected = new Set(selectedCourses);
    if (newSelected.has(courseId)) newSelected.delete(courseId);
    else newSelected.add(courseId);
    setSelectedCourses(newSelected);
  }

  // Enroll a single course
  async function handleEnrollSingle(courseId: string) {
    if (!studentId) return;
    setEnrollingCourseId(courseId);
    const newMessages = new Map(courseEnrollMessages);
    newMessages.delete(courseId);
    setCourseEnrollMessages(newMessages);

    try {
      const response = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, courseIds: [courseId] }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to enroll");

      if (data.errors?.length > 0) {
        const errorMsg = data.errors[0].message || "Failed to enroll";
        const newMessages = new Map(courseEnrollMessages);
        newMessages.set(courseId, { type: "error", text: errorMsg });
        setCourseEnrollMessages(newMessages);
      } else {
        setEnrolledCourseIds((prev) => new Set([...prev, courseId]));
        await fetchEnrolledCourses();
        await fetch("/api/create-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId }),
        });
        const newMessages = new Map(courseEnrollMessages);
        newMessages.set(courseId, { type: "success", text: "Successfully enrolled!" });
        setCourseEnrollMessages(newMessages);
        setTimeout(() => {
          setCourseEnrollMessages((prev) => {
            const updated = new Map(prev);
            updated.delete(courseId);
            return updated;
          });
        }, 3000);
      }
    } catch (err) {
      console.error("Error enrolling:", err);
      const newMessages = new Map(courseEnrollMessages);
      newMessages.set(courseId, {
        type: "error",
        text: err instanceof Error ? err.message : "Failed to enroll",
      });
      setCourseEnrollMessages(newMessages);
    } finally {
      setEnrollingCourseId(null);
    }
  }

  // Enroll multiple
  async function handleEnroll() {
    if (selectedCourses.size === 0 || !studentId) return;
    setEnrolling(true);
    setEnrollMessage(null);

    try {
      const response = await fetch("/api/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          courseIds: Array.from(selectedCourses),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to enroll");

      if (data.errors?.length > 0) {
        const errorMessages = data.errors.map((e: any) => `${e.courseId}: ${e.message}`).join(", ");
        setEnrollMessage({ type: "error", text: `Some enrollments failed: ${errorMessages}` });
      } else {
        setEnrollMessage({
          type: "success",
          text: `Successfully enrolled in ${data.enrolledCourses.length} course(s)!`,
        });
        await fetch("/api/create-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId }),
        });
        await fetchEnrolledCourses();
      }
      setSelectedCourses(new Set());
    } catch (err) {
      console.error("Error enrolling:", err);
      setEnrollMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to enroll in courses",
      });
    } finally {
      setEnrolling(false);
    }
  }

  // Not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-100">
        <Header />
        <HeroSection />
      </div>
    );
  }

  // Logged in: show catalog + filter + actions
  return (
    <div className="min-h-screen bg-slate-100">
      <Header />
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Catalog Navigation */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex flex-wrap gap-4">
            <button
              onClick={() => router.push("/catalog")}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
            >
              Course Catalog
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">
            Search Courses by Year and Term
          </h2>

          {/* Year/Term/Dept selectors */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Department</label>
              <select
                value={dept}
                onChange={(e) => setDept(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">All Departments</option>
                {departments.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Button */}
          <div className="mb-6">
            <button
              onClick={fetchFilteredCourses}
              disabled={coursesLoading || (!year && !term && !dept)}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white font-semibold py-2 px-6 rounded-lg transition-colors"
            >
              {coursesLoading ? "Searching..." : "Search"}
            </button>
          </div>

          {/* Results */}
          {coursesLoading ? (
            <p className="text-slate-600">Loading courses...</p>
          ) : filteredCourses.length > 0 ? (
            <div className="space-y-4">
              {filteredCourses.map((course, index) => {
                const isSelected = selectedCourses.has(course.courseid);
                const normalizedCourseId = String(course.courseid ?? "").trim().toUpperCase();
                const isCompleted = !!completedCourseIds[normalizedCourseId];
                return (
                  <div
                    key={`${course.courseid}-${index}`}
                    className={`border-l-4 ${
                      isCompleted
                        ? "border-green-600 bg-green-50"
                        : isSelected
                        ? "border-blue-600 bg-blue-50"
                        : "border-green-600 bg-slate-50"
                    } p-4 rounded transition-colors`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleCourseToggle(course.courseid)}
                        className="mt-1 w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                      />
                      <div className="flex-1">
                        <h4 className="font-bold text-slate-800 mb-1">{course.title}</h4>
                        <p className="text-sm text-slate-600 mb-1">Course ID: {course.courseid}</p>
                        <p className="text-xs text-slate-600">Instructor: {course.instructor}</p>
                      </div>

                      {/* ✅ Course Actions */}
                      <div className="mt-2 flex items-center gap-2">
                        {isCompleted ? (
                          <span className="bg-green-600 text-white font-semibold py-2 px-4 rounded-lg text-sm">
                            Completed
                          </span>
                        ) : enrolledCourseIds.has(course.courseid) ? (
                          <span className="bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs font-semibold">
                            Enrolled
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEnrollSingle(course.courseid)}
                              disabled={enrollingCourseId === course.courseid || !studentId}
                              className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed text-white font-semibold py-2 px-4 rounded-lg transition-colors text-sm"
                            >
                              {enrollingCourseId === course.courseid
                                ? "Enrolling..."
                                : "Enroll"}
                            </button>
                            {courseEnrollMessages.has(course.courseid) && (
                              <span
                                className={`text-xs px-2 py-1 rounded ${
                                  courseEnrollMessages.get(course.courseid)?.type === "success"
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {courseEnrollMessages.get(course.courseid)?.text}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-slate-600">No courses found.</p>
          )}
        </div>
      </div>
    </div>
  );
}

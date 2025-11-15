"use client"

export default function SearchFilters({
  year,
  setYear,
  term,
  setTerm,
}: {
  year: string
  setYear: (year: string) => void
  term: string
  setTerm: (term: string) => void
}) {
  const years = ["1", "2", "3", "4"]
  const terms = ["Fall", "Spring"]

  return (
    <div className="bg-white rounded-lg p-6 shadow-md h-fit sticky top-6">
      <h2 className="text-xl font-bold text-slate-800 mb-6">Filters</h2>

      {/* Year Filter */}
      <div className="mb-8">
        <label className="block text-sm font-semibold text-slate-700 mb-3">Year</label>
        <div className="space-y-2">
          <button
            onClick={() => setYear("")}
            className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
              year === "" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            All Years
          </button>
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                year === y ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
              }`}
            >
              Year {y}
            </button>
          ))}
        </div>
      </div>

      {/* Term Filter */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-3">Term</label>
        <div className="space-y-2">
          <button
            onClick={() => setTerm("")}
            className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
              term === "" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
            }`}
          >
            All Terms
          </button>
          {terms.map((t) => (
            <button
              key={t}
              onClick={() => setTerm(t)}
              className={`w-full text-left px-4 py-2 rounded-lg transition-colors ${
                term === t ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

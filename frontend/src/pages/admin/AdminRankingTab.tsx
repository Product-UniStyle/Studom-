import { useEffect, useMemo, useState } from 'react'
import { Calculator, Download, Search, UploadCloud } from 'lucide-react'
import { downloadRankingSheet, getRanking, importAiSheet } from '../../lib/adminApi'
import type { RankingResponse, RankingType } from '../../lib/adminApi'
import Pagination from '../../components/ui/Pagination'
import AdminImportModal from './AdminImportModal'
import RankingCalculationModal from './RankingCalculationModal'

const PAGE_SIZE = 20

const TYPES: { key: RankingType; label: string }[] = [
  { key: 'University', label: 'Universities & Colleges' },
  { key: 'School', label: 'Schools' },
  { key: 'Tuition', label: 'Tuition Centres' },
]

const SELECT_CLASS =
  'w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-brand-blue focus:outline-none sm:w-auto'

export default function AdminRankingTab() {
  const [type, setType] = useState<RankingType>('University')
  const [filterKey, setFilterKey] = useState('all')
  const [city, setCity] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [ranking, setRanking] = useState<RankingResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [openPlaceId, setOpenPlaceId] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let ignore = false
    getRanking({ type, filter: filterKey, city })
      .then((res) => {
        if (ignore) return
        setRanking(res)
        setError(null)
      })
      .catch((err) => {
        if (!ignore) setError(err instanceof Error ? err.message : 'Failed to load the ranking')
      })
    return () => {
      ignore = true
    }
  }, [type, filterKey, city, refreshKey])

  function selectType(next: RankingType) {
    if (next === type) return
    // The filters and cities belong to the old type.
    setRanking(null)
    setType(next)
    setFilterKey('all')
    setCity('')
    setSearch('')
    setPage(1)
  }

  async function handleExport() {
    setExporting(true)
    setError(null)
    try {
      await downloadRankingSheet()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  const filter = ranking?.filters.find((f) => f.key === filterKey)
  const openPlace = ranking?.places.find((p) => p._id === openPlaceId)

  const places = useMemo(() => {
    const text = search.trim().toLowerCase()
    return (ranking?.places ?? []).filter((p) => p.name.toLowerCase().includes(text))
  }, [ranking, search])
  const totalPages = Math.max(1, Math.ceil(places.length / PAGE_SIZE))

  const scores = (ranking?.places ?? []).flatMap((p) => p.scores[filterKey]?.score ?? [])
  const average = scores.length > 0 ? scores.reduce((sum, s) => sum + s, 0) / scores.length : null
  const stats = [
    { label: 'Places', value: ranking?.places.length ?? 0 },
    { label: 'Places with a score', value: scores.length },
    { label: 'Best score', value: scores.length > 0 ? Math.max(...scores).toFixed(2) : '-' },
    { label: 'Average score', value: average?.toFixed(2) ?? '-' },
  ]

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-black">AI ALGORITHM</h2>
          <p className="mt-1 text-sm text-gray-500">See how each place gets its score, label and rank in search.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setImportOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-blue/90"
          >
            <UploadCloud className="h-3.5 w-3.5" /> Upload Sheet
          </button>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> {exporting ? 'Exporting...' : 'Export Sheet'}
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t.key}
            aria-pressed={type === t.key}
            onClick={() => selectType(t.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              type === t.key
                ? 'bg-brand-blue text-white'
                : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {!ranking && !error && <p className="mt-10 text-center text-sm text-gray-400">Loading...</p>}

      {ranking && filter && (
        <>
          <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="font-semibold text-black">Formula for {filter.name}</h3>
            <p className="mt-1 text-sm text-gray-500">
              Each place has marks out of 10 from the sheet. Each mark counts for the percentage below, and together
              they give one score out of 10. A missing mark is left out, so it does not pull the score down.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(filter.formula).map(([key, percent]) => (
                <div key={key} className="text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-gray-700">{ranking.markNames[key]}</span>
                    <span className="font-semibold text-black">{percent}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-brand-blue" style={{ width: `${percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2 text-xs text-gray-600">
              {filter.labels ? (
                filter.labels.map(({ label, from }, i) => (
                  <span key={label} className="rounded-full bg-gray-100 px-3 py-1.5">
                    <span className="font-semibold text-black">{label}</span>{' '}
                    {i === filter.labels!.length - 1 ? 'below 2' : `${from} and above`}
                  </span>
                ))
              ) : (
                <span className="rounded-full bg-gray-100 px-3 py-1.5">
                  10 = Available, 0 = Not Available, no mark = Not known
                </span>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                <div className="text-xs text-gray-500">{s.label}</div>
                <div className="mt-1 text-xl font-semibold text-black">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter"
                value={filterKey}
                onChange={(e) => {
                  setFilterKey(e.target.value)
                  setPage(1)
                }}
                className={SELECT_CLASS}
              >
                {ranking.filters.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="City"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value)
                  setPage(1)
                }}
                className={SELECT_CLASS}
              >
                <option value="">All cities</option>
                {ranking.cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <div className="relative w-full sm:ml-auto sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search by name..."
                  className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-500">
                    <th className="pb-3 pr-4 font-medium">Rank</th>
                    <th className="pb-3 pr-4 font-medium">Name</th>
                    <th className="pb-3 pr-4 font-medium">City</th>
                    <th className="pb-3 pr-4 font-medium">Score</th>
                    <th className="pb-3 pr-4 font-medium">Label</th>
                    <th className="pb-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {places.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-gray-400">
                        No places found.
                      </td>
                    </tr>
                  )}
                  {places.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((p) => {
                    const { score, label } = p.scores[filterKey]
                    return (
                      <tr key={p._id} className="border-b border-gray-50 text-gray-800">
                        <td className="py-3 pr-4 font-semibold">{p.position === null ? '-' : `#${p.position}`}</td>
                        <td className="py-3 pr-4 font-medium">{p.name}</td>
                        <td className="py-3 pr-4">{p.city}</td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          {score === null ? '-' : `${score.toFixed(2)} / 10`}
                        </td>
                        <td className="py-3 pr-4">{label ?? '-'}</td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => setOpenPlaceId(p._id)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            <Calculator className="h-3.5 w-3.5" /> Calculation
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}
          </div>
        </>
      )}

      {ranking && filter && openPlace && (
        <RankingCalculationModal
          place={openPlace}
          ranking={ranking}
          filter={filter}
          area={city || 'all cities'}
          onSelectFilter={(key) => {
            setFilterKey(key)
            setPage(1)
          }}
          onClose={() => setOpenPlaceId(null)}
        />
      )}

      {importOpen && (
        <AdminImportModal
          title="Upload AI Algorithm Sheet"
          description={
            <>
              Upload the Studom AI Algorithm Sheet, or a file from <strong>Export Sheet</strong> after changing its
              marks. It reads only the three <code>Normalised value</code> tabs, and each needs an <code>ID</code> column.
              Only places already on the website are updated. The percentages are not read from the sheet.
            </>
          }
          importFn={importAiSheet}
          onClose={() => setImportOpen(false)}
          onImported={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </>
  )
}

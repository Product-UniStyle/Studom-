import { Link, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageShell from '../../components/layout/PageShell'
import Pagination from '../../components/ui/Pagination'
import FilterDropdown from '../../components/ui/FilterDropdown'
import { getPublicUniversityFacets, listPublicUniversities, UNIVERSITY_AND_COLLEGE } from '../../lib/publicApi'
import type { PublicUniversityListItem } from '../../lib/publicApi'
import { useApplyFlow } from '../../context/ApplyFlowContext'

const PAGE_SIZE = 7
const ALL_LOCATIONS = 'All Locations'
const ALL_FIELDS = 'All Fields'

export default function SelectUniversitiesPage() {
  const { selectedUniversities, toggleUniversity, universitySearch, setUniversitySearch } = useApplyFlow()
  const { query, country, location, field, applied, page } = universitySearch
  const updateFilters = (patch: Partial<Pick<typeof universitySearch, 'query' | 'country' | 'location' | 'field'>>) =>
    setUniversitySearch((previous) => ({ ...previous, ...patch, page: 1 }))
  const [items, setItems] = useState<PublicUniversityListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [countries, setCountries] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [fields, setFields] = useState<string[]>([])

  const navigate = useNavigate()

  useEffect(() => {
    getPublicUniversityFacets({ type: UNIVERSITY_AND_COLLEGE })
      .then((res) => {
        setCountries(res.countries)
        setFields(res.fieldsOfStudy)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    getPublicUniversityFacets({ type: UNIVERSITY_AND_COLLEGE, country: country || undefined })
      .then((res) => setCities(res.cities))
      .catch(() => {})
  }, [country])

  useEffect(() => {
    if (!applied) return
    let cancelled = false
    setLoading(true)
    setError(null)
    const t = setTimeout(() => {
      listPublicUniversities({
        type: UNIVERSITY_AND_COLLEGE,
        search: query || undefined,
        country: country || undefined,
        city: location !== ALL_LOCATIONS ? location : undefined,
        fieldOfStudy: field !== ALL_FIELDS ? field : undefined,
        page,
        limit: PAGE_SIZE,
      })
        .then((res) => {
          if (cancelled) return
          setItems(res.items)
          setTotal(res.total)
        })
        .catch((err) => {
          if (cancelled) return
          setError(err instanceof Error ? err.message : 'Failed to load results')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [applied, query, country, location, field, page])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const selectedIds = new Set(selectedUniversities.map((u) => u.id))

  return (
    <PageShell hideFooter>
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8 lg:px-[6.5rem] py-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-black px-6 py-3 lg:flex-row lg:items-center lg:divide-x lg:divide-gray-300 lg:rounded-full">
          <FilterDropdown
            label="COUNTRY"
            value={country}
            placeholder="Select country"
            options={country && !countries.includes(country) ? [country, ...countries] : countries}
            onChange={(value) => updateFilters({ country: value })}
          />
          <FilterDropdown
            label="LOCATION"
            value={location}
            placeholder={ALL_LOCATIONS}
            options={[ALL_LOCATIONS, ...cities]}
            onChange={(value) => updateFilters({ location: value })}
          />
          <FilterDropdown
            label="FIELD OF STUDY"
            value={field}
            placeholder={ALL_FIELDS}
            options={[ALL_FIELDS, ...fields]}
            onChange={(value) => updateFilters({ field: value })}
          />
          <div className="flex justify-center pl-0 lg:pl-6">
            <button
              onClick={() => setUniversitySearch((previous) => ({ ...previous, applied: true }))}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-8">
          <h1 className="font-script text-3xl text-brand-blue">
            Apply to Universities and Colleges
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Select the universities and colleges you want to apply to using your saved
            profile.
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => updateFilters({ query: e.target.value })}
              placeholder="Search universities and colleges..."
              className="w-full rounded-full border border-gray-200 py-2.5 pl-9 pr-4 text-sm focus:border-brand-blue focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-4">
            <span className="whitespace-nowrap rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-brand-blue">
              {selectedUniversities.length} selected
            </span>
            <button
              onClick={() => navigate('/apply/essays')}
              disabled={selectedUniversities.length === 0}
              className="whitespace-nowrap rounded-full bg-brand-blue px-8 py-3 text-sm font-semibold text-white hover:bg-brand-blue/90 disabled:opacity-40"
            >
              Proceed
            </button>
          </div>
        </div>

        {error && <p className="mt-6 text-sm text-red-600">{error}</p>}

        {!applied ? (
          <div className="mt-10 flex min-h-[400px] items-center justify-center">
            <p className="text-center text-gray-400">
              Choose a country and click search to see universities and colleges.
            </p>
          </div>
        ) : loading ? (
          <p className="mt-10 text-center text-gray-400">Loading...</p>
        ) : items.length === 0 ? (
          <p className="mt-10 text-center text-gray-400">No universities or colleges found.</p>
        ) : (
          <div className="mt-6 divide-y divide-gray-100 rounded-2xl border border-gray-100">
            {items.map((u) => {
              const selected = selectedIds.has(u._id)
              return (
                <div
                  key={u._id}
                  className="flex items-center justify-between gap-4 px-6 py-4"
                >
                  <div>
                    <div className="font-semibold text-black">
                      {u.name}{' '}
                      <span className="ml-1 text-sm font-normal text-gray-400">
                        | {u.city}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <Link
                      to={`/universities/${u.slug || u._id}`}
                      className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-semibold text-black hover:bg-gray-50"
                    >
                      Profile
                    </Link>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() =>
                        toggleUniversity({ id: u._id, slug: u.slug, name: u.name, city: u.city, country: u.country, logo: u.logo })
                      }
                      aria-label={selected ? `Deselect ${u.name}` : `Select ${u.name}`}
                      className="h-5 w-5 cursor-pointer rounded border-gray-300 text-black focus:ring-black"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {applied && totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={(nextPage) => setUniversitySearch((previous) => ({ ...previous, page: nextPage }))}
          />
        )}

        {applied && (
          <div className="mt-8">
            <span className="text-sm text-gray-500">
              {total} universities and colleges available
            </span>
          </div>
        )}
      </div>
    </PageShell>
  )
}

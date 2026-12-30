import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Heart } from 'lucide-react'
import PageShell from '../components/layout/PageShell'
import SafeImage from '../components/ui/SafeImage'
import Pagination from '../components/ui/Pagination'
import FilterDropdown from '../components/ui/FilterDropdown'
import { getPublicUniversityFacets, listPublicUniversities, UNIVERSITY_AND_COLLEGE } from '../lib/publicApi'
import { getStudentToken } from '../lib/studentApi'
import { getFavoriteIds, setFavoriteIds } from '../lib/favorites'
import type { PublicUniversityListItem, RankingFilter } from '../lib/publicApi'
import {
  ADDITIONAL_FILTER_NARRATIVES,
  COLLEGE_FILTER_NARRATIVES,
  SCHOOL_FILTER_NARRATIVES,
  TUITION_FILTER_NARRATIVES,
} from '../data/additionalFilterNarratives'
import { getPlaceNames, toTitleCase } from '../lib/placeNames'
import { useTypedNarrative, renderTypedSegments } from '../lib/useTypedNarrative'

// Each filter's name on the page, and the ranking the server uses for it.
const SHARED_RANKINGS: Record<string, RankingFilter> = {
  'Tuition Fees': 'tuitionFees',
  'Student Population': 'studentPopulation',
  'Student-to-Faculty Ratio': 'studentFacultyRatio',
  'International Student %': 'internationalStudents',
  Scholarships: 'scholarships',
}
const UNIVERSITY_RANKINGS: Record<string, RankingFilter> = {
  All: 'all',
  'QS Ranking': 'qsRanking',
  ...SHARED_RANKINGS,
}
const RANKINGS_BY_TYPE: Record<string, Record<string, RankingFilter>> = {
  University: UNIVERSITY_RANKINGS,
  College: UNIVERSITY_RANKINGS,
  School: { All: 'all', Performance: 'performance', ...SHARED_RANKINGS },
  Tuition: { All: 'all', Rank: 'ratingsReviews' },
}

const NARRATIVES_BY_TYPE: Record<string, typeof ADDITIONAL_FILTER_NARRATIVES> = {
  School: SCHOOL_FILTER_NARRATIVES,
  Tuition: TUITION_FILTER_NARRATIVES,
  College: COLLEGE_FILTER_NARRATIVES,
}

/** The place's real value for the chosen filter, shown next to its label. */
function cardValue(filter: string, u: PublicUniversityListItem): string | null {
  switch (filter) {
    case 'QS Ranking': {
      const rank = u.qsRankText || u.qsRank
      return rank ? `QS Rank ${rank}` : 'Not QS Ranked'
    }
    case 'Performance':
      return `Performance: ${u.performance || 'N/A'}`
    case 'Tuition Fees':
      return u.tuitionFees || 'Tuition Fees N/A'
    case 'Student Population':
      return u.studentPopulation ? `Population ${u.studentPopulation.toLocaleString()}` : 'Population N/A'
    case 'Student-to-Faculty Ratio':
      return `Ratio ${u.studentFacultyRatio || 'N/A'}`
    case 'International Student %':
      return u.internationalStudentPercent === undefined
        ? 'International % N/A'
        : `${u.internationalStudentPercent}% International`
    case 'Rank':
      return u.aggregateRating ? `★ ${u.aggregateRating} (${u.aggregateReviewCount || 0})` : 'No reviews'
    default:
      return null
  }
}

const MODE_OPTIONS = ['All', 'Online', 'Offline', 'Online/Offline', 'Home Tuition', 'Private Tutor']

const TYPE_PARAM_MAP: Record<string, string> = {
  schools: 'School',
  school: 'School',
  universities: 'University',
  university: 'University',
  tuition: 'Tuition',
  college: 'College',
  colleges: 'College',
}

const PAGE_SIZE = 20
const NARRATIVE_PLAYED_KEY = 'studom.searchNarrativePlayed'

export default function UniversitySearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const typeParam = searchParams.get('type') || ''
  const type = TYPE_PARAM_MAP[typeParam.toLowerCase()] || ''

  const isSchool = type === 'School'
  const isTuition = type === 'Tuition'
  const placesName = getPlaceNames(type).many
  // The universities page also shows colleges. Both are scored the same way.
  const searchedTypes = type === 'University' ? UNIVERSITY_AND_COLLEGE : type || undefined

  const country = searchParams.get('country') || ''
  const location = searchParams.get('location') || ''
  // Tuition centres have no field of study, so an old link's value is ignored.
  const field = (!isTuition && searchParams.get('field')) || 'All'
  const mode = searchParams.get('mode') || 'All'
  const rankings = RANKINGS_BY_TYPE[type]
  const additionalParam = searchParams.get('additional') || 'All'
  const additional = rankings && additionalParam in rankings ? additionalParam : 'All'
  const ranking = rankings?.[additional]
  const query = searchParams.get('q') || ''
  const page = Number(searchParams.get('page') || '1')
  const applied = searchParams.get('applied') === '1'

  const updateParams = (
    patch: Record<string, string | undefined>,
    opts?: { resetPage?: boolean }
  ) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(patch).forEach(([key, value]) => {
      if (!value) next.delete(key)
      else next.set(key, value)
    })
    if (opts?.resetPage) next.set('page', '1')
    setSearchParams(next, { replace: true })
  }

  const previousType = useRef<string | undefined>(undefined)
  const navigate = useNavigate()
  const [showLoginPrompt, setShowLoginPrompt] = useState(false)
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(getFavoriteIds()))

  const toggleFavorite = (id: string) => {
    if (!getStudentToken()) {
      setShowLoginPrompt(true)
      return
    }
    setFavorites((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      setFavoriteIds([...next])
      return next
    })
  }

  const [items, setItems] = useState<PublicUniversityListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filterError, setFilterError] = useState(false)

  const [countries, setCountries] = useState<string[]>([])
  const [cities, setCities] = useState<string[]>([])
  const [fields, setFields] = useState<string[]>([])
  const [grades, setGrades] = useState<string[]>([])
  const [facetsLoading, setFacetsLoading] = useState(true)
  const [citiesLoading, setCitiesLoading] = useState(true)

  useEffect(() => {
    setFacetsLoading(true)
    getPublicUniversityFacets({ type: searchedTypes })
      .then((res) => {
        setCountries(res.countries)
        setFields(res.fieldsOfStudy)
        setGrades(res.grades)
      })
      .catch(() => {})
      .finally(() => setFacetsLoading(false))
    // Reset dependent filters only when the type is switched. On the first
    // mount (refresh, or Back from a detail page) the URL already holds the
    // user's filters, so keep them and only fill in a missing default country.
    if (previousType.current === undefined) {
      if (!country) updateParams({ country: 'United Arab Emirates' })
    } else if (previousType.current !== type) {
      updateParams(
        { field: undefined, additional: undefined, mode: undefined, country: country || 'United Arab Emirates' },
        { resetPage: true }
      )
    }
    previousType.current = type
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type])

  useEffect(() => {
    let cancelled = false
    setCitiesLoading(true)
    getPublicUniversityFacets({ type: searchedTypes, country: country || undefined })
      .then((res) => {
        if (!cancelled) setCities(res.cities)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCitiesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [searchedTypes, country])

  useEffect(() => {
    if (!applied || !country || !location) return
    let cancelled = false
    setLoading(true)
    setError(null)
    listPublicUniversities({
      search: query || undefined,
      type: searchedTypes,
      country: country || undefined,
      city: location || undefined,
      fieldOfStudy: !isSchool && field !== 'All' ? field : undefined,
      grade: isSchool && field !== 'All' ? field : undefined,
      mode: isTuition && mode !== 'All' ? mode : undefined,
      ranking,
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
    return () => {
      cancelled = true
    }
  }, [applied, query, searchedTypes, isSchool, isTuition, country, location, field, mode, ranking, page])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const headingPrefix = useMemo(() => {
    if (type) return `Top ${toTitleCase(getPlaceNames(type).many)} in `
    if (field !== 'All') {
      return isSchool ? `Top schools for ${field} in ` : `Top Universities for ${field} in `
    }
    return `Top Universities in `
  }, [type, field, isSchool])

  const handleSearch = () => {
    if (!country || !location) {
      setFilterError(true)
      return
    }
    setFilterError(false)
    // A fresh search click replays the typing effect.
    try {
      sessionStorage.removeItem(NARRATIVE_PLAYED_KEY)
    } catch {
      // ignore
    }
    setPlayedKey(null)
    updateParams({ applied: '1' }, { resetPage: true })
  }

  const narrative = (NARRATIVES_BY_TYPE[type] || ADDITIONAL_FILTER_NARRATIVES)[additional]
  // Remember which filter combination has already been typed, so coming back
  // (e.g. Back from a detail page) shows the text at once instead of replaying.
  const comboKey = [type, country, location, field, mode, additional].join('|')
  const [playedKey, setPlayedKey] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(NARRATIVE_PLAYED_KEY)
    } catch {
      return null
    }
  })
  const { introLen, poweredLen, ctaLen, done } = useTypedNarrative(applied ? narrative : null, {
    instant: playedKey === comboKey,
    onDone: () => {
      try {
        sessionStorage.setItem(NARRATIVE_PLAYED_KEY, comboKey)
      } catch {
        // storage unavailable — replay on Back is acceptable
      }
      setPlayedKey(comboKey)
    },
  })
  // Results appear only after the narrative has finished typing.
  const showResults = done

  return (
    <PageShell>
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 xl:px-[6.5rem]">
        <h1 className="sr-only">Search universities, schools and tuition centres</h1>
        {/* Filter bar */}
        <div className="flex flex-col gap-4 rounded-3xl border border-black px-6 py-3 md:flex-row md:rounded-full md:items-center md:gap-0 md:divide-x md:divide-gray-300">
          <FilterDropdown
            label="COUNTRY"
            value={country}
            placeholder="Select country"
            loading={facetsLoading}
            options={country && !countries.includes(country) ? [country, ...countries] : countries}
            onChange={(v) => {
              setFilterError(false)
              updateParams({ country: v, location: undefined }, { resetPage: true })
            }}
          />
          <FilterDropdown
            label="LOCATION"
            value={location}
            placeholder="Select location"
            loading={citiesLoading}
            options={cities}
            onChange={(v) => {
              setFilterError(false)
              updateParams({ location: v }, { resetPage: true })
            }}
          />
          {!isTuition && (
            <FilterDropdown
              label={isSchool ? 'GRADES' : 'FIELD OF STUDY'}
              value={field}
              placeholder={isSchool ? 'Select grade' : 'Select field of study'}
              loading={facetsLoading}
              options={['All', ...(isSchool ? grades : fields)]}
              onChange={(v) => {
                updateParams({ field: v === 'All' ? undefined : v }, { resetPage: true })
              }}
            />
          )}
          {isTuition && (
            <FilterDropdown
              label="MODE"
              value={mode}
              placeholder="Select mode"
              options={MODE_OPTIONS}
              onChange={(v) => updateParams({ mode: v === 'All' ? undefined : v }, { resetPage: true })}
            />
          )}
          <FilterDropdown
            label="ADDITIONAL FILTERS"
            value={additional}
            placeholder="Select filter"
            options={Object.keys(rankings || { All: 'all' })}
            onChange={(v) =>
              updateParams({ additional: v === 'All' ? undefined : v }, { resetPage: true })
            }
          />
          <div className="flex justify-center pl-0 md:pl-6">
            <button
              onClick={handleSearch}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600"
            >
              <Search className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!applied || !country || !location ? (
          <div className="flex flex-col items-center justify-center py-32 text-center">
            <SafeImage
              src="/university-filters.png"
              alt="University building"
              className="h-auto w-64 max-w-full object-contain"
            />
            <h2 className="mt-6 font-script text-2xl font-bold text-black">
              Please fill in the filters
            </h2>
            {filterError && (
              <p className="mt-2 font-script text-gray-500">
                Country and location are required to search.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <h1 className="font-script text-2xl font-bold text-black">
                {headingPrefix}
                <span className="text-3xl">{location || 'all locations'}</span>
              </h1>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  value={query}
                  onChange={(e) => {
                    updateParams({ q: e.target.value }, { resetPage: true })
                  }}
                  placeholder={`Search ${placesName}...`}
                  className="w-full rounded-full border border-gray-200 py-2.5 pl-9 pr-4 text-sm focus:border-brand-blue focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-2 space-y-2 font-script text-sm leading-relaxed text-gray-600">
              <p>{renderTypedSegments(narrative.intro, introLen)}</p>
              {poweredLen > 0 && <p>{renderTypedSegments(narrative.powered, poweredLen)}</p>}
              {ctaLen > 0 && <p>{renderTypedSegments(narrative.cta, ctaLen)}</p>}
            </div>

            {showResults && error && <p className="mt-6 text-sm text-red-600">{error}</p>}

            {!showResults ? (
              // Reserve the results' space while the narrative types so the footer doesn't jump up under the text
              <div className="min-h-[80vh]" aria-hidden />
            ) : loading ? (
              <p className="mt-10 text-center text-gray-400">Loading...</p>
            ) : items.length === 0 ? (
              <p className="mt-10 text-center text-gray-400">No results found.</p>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((u) => (
                  <Link
                    to={`/universities/${u.slug || u._id}`}
                    key={u._id}
                    className="group relative aspect-square overflow-hidden rounded-xl"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleFavorite(u._id)
                      }}
                      aria-label={favorites.has(u._id) ? 'Remove from favourites' : 'Add to favourites'}
                      className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur hover:bg-white/30"
                    >
                      <Heart
                        className={`h-4 w-4 ${favorites.has(u._id) ? 'fill-red-500 text-red-500' : 'text-white'}`}
                      />
                    </button>
                    {u.position && (
                      <div className="absolute left-3 top-3 z-10 flex h-8 min-w-8 items-center justify-center rounded-md bg-black/50 px-2 text-sm font-bold text-white backdrop-blur">
                        #{u.position}
                      </div>
                    )}
                    <SafeImage
                      src={u.image}
                      alt={u.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4 text-center text-white">
                      <div className="truncate text-xl font-semibold leading-snug">
                        {u.name}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
                        <span className="truncate">
                          {u.city || u.country || '-'}
                        </span>
                        {cardValue(additional, u) && (
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-white/20 px-2 py-0.5 backdrop-blur">
                            {cardValue(additional, u)}
                          </span>
                        )}
                      </div>
                      {ranking && (
                        <div className="mt-2 text-sm font-semibold">
                          {additional === 'Scholarships'
                            ? `Scholarships: ${u.label}`
                            : typeof u.score === 'number'
                              ? `${u.label} · ${u.score.toFixed(2)}/10`
                              : 'Not scored yet'}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {showResults && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={(p) => updateParams({ page: String(p) })}
              />
            )}
          </div>
        )}
      </div>

      {showLoginPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowLoginPrompt(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-black">Login required</h2>
            <p className="mt-2 text-sm text-gray-500">Please log in to add {placesName} to your favourites.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLoginPrompt(false)}
                className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/login')}
                className="rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white hover:bg-brand-blue/90"
              >
                Log in
              </button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

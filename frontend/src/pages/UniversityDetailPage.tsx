import { useEffect, useRef, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Award,
  Landmark,
  Info,
  Star,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { usePageSeo } from '../lib/seo'
import PageShell from '../components/layout/PageShell'
import TextField from '../components/form/TextField'
import FloatingSelectField from '../components/form/FloatingSelectField'
import SafeImage from '../components/ui/SafeImage'
import Avatar from '../components/ui/Avatar'
import Modal from '../components/ui/Modal'
import ContributorModal from '../components/university/ContributorModal'
import AddReviewModal from '../components/university/AddReviewModal'
import ArticleDisclaimer from '../components/ui/ArticleDisclaimer'
import { getInclusionIcon } from '../lib/inclusionIcons'
import {
  getPublicUniversity,
  listPublicUniversityReviews,
} from '../lib/publicApi'
import type {
  PublicUniversityDetail,
  PublicUniversityReview,
} from '../lib/publicApi'
import { getStudentToken, getStudentMe } from '../lib/studentApi'
import type { StudentProfile } from '../lib/studentApi'
import { DIAL_CODE_OPTIONS } from '../data/countryCodes'
import { getPlaceNames, toTitleCase } from '../lib/placeNames'

const getConnectReasons = (placeTitle: string) => [
  'General Enquiry',
  `${placeTitle} Admissions`,
  'Application Support',
  `${placeTitle} Partnership`,
  'Business Collaboration',
  'Technical Support',
  'Feedback & Suggestions',
  'Other',
]

export default function UniversityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [uni, setUni] = useState<PublicUniversityDetail | null>(null)
  const [reviews, setReviews] = useState<PublicUniversityReview[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [student, setStudent] = useState<StudentProfile | null>(null)
  const [showContributorInfo, setShowContributorInfo] = useState(false)
  const [showContributorModal, setShowContributorModal] = useState(false)
  const [showReviewModal, setShowReviewModal] = useState(false)
  const [activeReview, setActiveReview] = useState<PublicUniversityReview | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const reviewsScrollRef = useRef<HTMLDivElement>(null)

  usePageSeo(
    uni ? `${uni.name}, ${uni.city}` : undefined,
    uni ? uni.detail?.about?.[0] || `Rankings, fees, reviews and how to apply to ${uni.name} in ${uni.city}, ${uni.country}.` : undefined,
  )

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setError(null)
    getPublicUniversity(id)
      .then((res) => {
        if (cancelled) return
        setUni(res)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Page not found')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    listPublicUniversityReviews(id)
      .then((res) => {
        if (!cancelled) setReviews(res.items)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!getStudentToken()) return
    let cancelled = false
    getStudentMe()
      .then((res) => {
        if (!cancelled) setStudent(res.student)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (lightboxIndex == null) return
    const galleryLength = uni?.detail?.gallery?.length || 0
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setLightboxIndex(null)
      } else if (galleryLength > 1 && e.key === 'ArrowLeft') {
        setLightboxIndex((i) => (i! - 1 + galleryLength) % galleryLength)
      } else if (galleryLength > 1 && e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i! + 1) % galleryLength)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [lightboxIndex, uni])

  if (loading) {
    return (
      <PageShell>
        <div className="py-32 text-center text-gray-400">Loading...</div>
      </PageShell>
    )
  }

  if (error || !uni) {
    return (
      <PageShell>
        <div className="py-32 text-center text-gray-400">
          {error || 'Page not found'}
        </div>
      </PageShell>
    )
  }

  const placeName = getPlaceNames(uni.type).one
  const isSchool = uni.type === 'School'
  // Only universities have a QS rank, and only schools have a performance rating.
  const hasRating = isSchool || uni.type === 'University'
  const gallery = uni.detail?.gallery || []
  const about = uni.detail?.about || []
  const website = uni.detail?.website
  const inclusions = uni.inclusions || []
  const avgRating = uni.aggregateRating
  const reviewCount = uni.aggregateReviewCount ?? reviews.length

  const scrollReviews = (direction: 'left' | 'right') => {
    const width = reviewsScrollRef.current?.clientWidth ?? 320
    reviewsScrollRef.current?.scrollBy({
      left: direction === 'left' ? -width : width,
      behavior: 'smooth',
    })
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 xl:px-[6.5rem] py-8">
        {/* Gallery */}
        <h1 className="sr-only">{uni.name}</h1>
        {gallery.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SafeImage
              src={gallery[0]}
              alt={uni.name}
              onClick={() => setLightboxIndex(0)}
              className="h-64 w-full cursor-pointer rounded-xl object-cover md:col-span-2 md:h-[22rem]"
            />
            <div className="grid grid-cols-2 gap-3">
              {gallery.slice(1, 5).map((src, i) => {
                const isLast = i === 3
                const remaining = gallery.length - 5
                return (
                  <div key={i} className="relative">
                    <SafeImage
                      src={src}
                      alt=""
                      onClick={() => setLightboxIndex(i + 1)}
                      className="h-32 w-full cursor-pointer rounded-xl object-cover md:h-[10.25rem]"
                    />
                    {isLast && remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(i + 1)}
                        className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50 text-sm font-semibold text-white hover:bg-black/60"
                      >
                        +{remaining} more
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* University logo and About heading, with independently aligned stats */}
        <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-center">
              <SafeImage
                src={uni.logo}
                alt={uni.name}
                className="h-auto max-h-28 w-auto max-w-[240px] object-contain"
              />
            </div>
            <div className="mt-10 flex items-center justify-between border-b border-brand-blue pb-2">
              <h2 className="text-lg font-bold tracking-wide text-brand-blue">
                ABOUT {placeName.toUpperCase()}
              </h2>
              <div className="relative flex items-center gap-1 text-sm text-brand-blue">
                <button
                  type="button"
                  onClick={() => setShowContributorInfo((v) => !v)}
                  className="text-brand-blue hover:text-brand-blue/80"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowContributorModal(true)}
                  className="hover:underline"
                >
                  BECOME A CONTRIBUTOR
                </button>
                {showContributorInfo && (
                  <div className="absolute right-0 top-full z-10 mt-2 w-72 rounded-xl bg-gray-800 p-4 text-white shadow-lg">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">What does a Contributor do?</p>
                      <button
                        type="button"
                        onClick={() => setShowContributorInfo(false)}
                        className="shrink-0 text-gray-400 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-gray-300">
                      A Contributor needs to keep the {placeName}'s Studom page up to date by checking and updating
                      {placeName} information, and uploading the latest news, blogs and events so students always see
                      accurate and current information.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="w-full rounded-xl border border-gray-100 p-6 shadow-sm lg:mb-2 lg:w-[calc((100%_-_5rem)/3)] lg:shrink-0">
            <div className="flex items-center gap-2 2xl:gap-6">
              {hasRating && (
                <>
                  <div className="flex items-center gap-2 2xl:gap-3">
                    <Award className="h-6 w-6 shrink-0 text-brand-blue" />
                    <div>
                      <div className="text-xs text-gray-500">
                        {isSchool ? 'PERFORMANCE' : 'QS RANKING'}
                      </div>
                      <div className="text-lg font-bold text-brand-blue">
                        {(isSchool ? uni.performance : uni.qsRank) || 'N/A'}
                      </div>
                    </div>
                  </div>
                  <div className="h-10 w-px shrink-0 bg-gray-200" />
                </>
              )}
              <div className="flex items-center gap-2 2xl:gap-3">
                <Landmark className="h-6 w-6 shrink-0 text-brand-blue" />
                <div>
                  <div className="text-xs text-gray-500">
                    {placeName.toUpperCase()} ORIGIN
                  </div>
                  <div className="text-lg font-bold text-brand-blue">{uni.origin || '-'}</div>
                </div>
              </div>
            </div>
            <div className="my-4 border-t border-gray-100" />
            <Link
              to="/profile/build"
              className="block w-full rounded-lg bg-brand-blue py-3 text-center text-base font-semibold text-white hover:bg-brand-blue/90"
            >
              Build Your Profile
            </Link>
          </div>
        </div>

        {/* About + connect */}
        <div className="mt-4 grid grid-cols-1 gap-10 lg:mt-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="space-y-4 text-base font-medium leading-relaxed text-gray-600">
              {about.length > 0 ? (
                about.map((p, i) => <p key={i}>{p}</p>)
              ) : (
                <p className="text-gray-400">No description available yet.</p>
              )}
            </div>
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block text-sm font-medium text-brand-blue"
              >
                View Website →
              </a>
            )}
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-gray-100 p-6 shadow-sm">
              <h2 className="mb-4 text-center font-bold tracking-wide text-black">
                CONNECT WITH US
              </h2>
              <p className="mb-4 text-base text-gray-500">
                Have questions or need more information? Reach out to the
                {placeName} team directly.
              </p>
              <TextField label="Full Name" placeholder="" labelClassName="text-gray-400" />
              <TextField
                label="Email Address"
                type="email"
                placeholder=""
                className="mt-4"
                labelClassName="text-gray-400"
              />
              <div className="mt-4 flex gap-2">
                <div className="w-24 shrink-0">
                  <FloatingSelectField label="Code" options={DIAL_CODE_OPTIONS} />
                </div>
                <div className="mt-5 w-px shrink-0 self-stretch bg-gray-300" aria-hidden="true" />
                <TextField
                  className="flex-1"
                  type="tel"
                  label="Mobile Number"
                  labelClassName="text-gray-400"
                />
              </div>
              <FloatingSelectField
                label="Reason to Connect"
                options={getConnectReasons(toTitleCase(placeName))}
                className="mt-4"
              />
              <button className="mt-4 w-full rounded-lg bg-brand-blue py-3 text-base font-semibold text-white hover:bg-brand-blue/90">
                Send Message
              </button>
            </div>
          </div>
        </div>

        {/* Inclusions */}
        {inclusions.length > 0 && (
          <div className="mt-14">
            <h2 className="mb-6 text-lg font-bold uppercase text-black">
              What inclusions does {uni.name} offer
            </h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 md:grid-cols-5">
              {inclusions.map((item) => {
                const Icon = getInclusionIcon(item.label)
                return (
                  <div key={item._id} className="flex items-center gap-3">
                    <Icon className="h-6 w-6 shrink-0 text-black" strokeWidth={1.5} />
                    <span className="text-base text-gray-700">{item.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Reviews */}
        <div className="mt-14">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold uppercase text-black">
              Student Reviews
              {avgRating != null && (
                <span className="flex items-center gap-1 text-yellow-500">
                  <Star className="h-4 w-4 fill-current" /> {avgRating}
                </span>
              )}
              <span className="text-sm font-normal text-gray-400">
                ({reviewCount} reviews)
              </span>
            </h2>
            <button
              onClick={() => {
                if (student) {
                  setShowReviewModal(true)
                } else {
                  navigate('/student/login')
                }
              }}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-black hover:bg-gray-50"
            >
              + Write a Review
            </button>
          </div>
          {reviews.length === 0 ? (
            <p className="mt-6 text-sm text-gray-400">No reviews yet.</p>
          ) : (
            <div className="mt-6">
              {reviews.length > 4 && (
                <div className="mb-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => scrollReviews('left')}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                    aria-label="Scroll reviews left"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollReviews('right')}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                    aria-label="Scroll reviews right"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div
                ref={reviewsScrollRef}
                className="flex gap-6 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {reviews.map((r) => {
                  const isLong = r.text.length > 140
                  return (
                    <div
                      key={r._id}
                      className="w-[calc((100%_-_4.5rem)/4)] shrink-0"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar src={r.reviewerAvatar} name={r.reviewerName} className="h-8 w-8 text-xs" />
                        <div>
                          <div className="text-sm font-semibold text-black">
                            {r.reviewerName}
                          </div>
                          <div className="text-xs text-gray-400">
                            {r.reviewerMeta || r.platform || ''}
                          </div>
                        </div>
                      </div>
                      {r.rating != null && (
                        <div className="mt-2 flex text-yellow-500">
                          {Array.from({ length: 5 }).map((_, s) => (
                            <Star
                              key={s}
                              className={`h-3 w-3 ${s < r.rating! ? 'fill-current' : ''}`}
                            />
                          ))}
                        </div>
                      )}
                      <p
                        className={`mt-2 text-sm leading-relaxed text-gray-600 ${
                          isLong ? 'line-clamp-3' : ''
                        }`}
                      >
                        {r.text}
                      </p>
                      {isLong && (
                        <button
                          type="button"
                          onClick={() => setActiveReview(r)}
                          className="mt-1 text-sm font-medium text-black underline underline-offset-2"
                        >
                          Show more
                        </button>
                      )}
                      <div className="mt-2 text-xs text-gray-400">
                        {new Date(r.date).toLocaleDateString()}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Map */}
        <div className="mt-14">
          <h2 className="mb-4 text-lg font-bold tracking-wide text-black">
            WHERE YOU'LL BE
          </h2>
          <div className="h-96 w-full overflow-hidden rounded-xl border border-purple-200">
            <iframe
              title="map"
              className="h-full w-full"
              loading="lazy"
              src={`https://www.google.com/maps?q=${encodeURIComponent(
                uni.name + ' ' + (uni.city || '')
              )}&output=embed`}
            />
          </div>
        </div>

        <ArticleDisclaimer />
      </div>

      {showContributorModal && (
        <ContributorModal
          universityId={uni._id}
          universityName={uni.name}
          placeName={placeName}
          onClose={() => setShowContributorModal(false)}
        />
      )}

      {showReviewModal && (
        <AddReviewModal
          universityId={uni._id}
          universityName={uni.name}
          placeName={placeName}
          onClose={() => setShowReviewModal(false)}
        />
      )}

      {activeReview && (
        <Modal title={activeReview.reviewerName} onClose={() => setActiveReview(null)} maxWidthClassName="max-w-md">
          <div className="flex items-center gap-3">
            <Avatar src={activeReview.reviewerAvatar} name={activeReview.reviewerName} className="h-10 w-10 text-sm" />
            <div>
              <div className="text-sm font-semibold text-black">{activeReview.reviewerName}</div>
              <div className="text-xs text-gray-400">
                {activeReview.reviewerMeta || activeReview.platform || ''}
              </div>
            </div>
          </div>
          {activeReview.rating != null && (
            <div className="mt-3 flex text-yellow-500">
              {Array.from({ length: 5 }).map((_, s) => (
                <Star
                  key={s}
                  className={`h-4 w-4 ${s < activeReview.rating! ? 'fill-current' : ''}`}
                />
              ))}
            </div>
          )}
          <p className="mt-4 text-sm leading-relaxed text-gray-600">{activeReview.text}</p>
          <div className="mt-4 text-xs text-gray-400">
            {new Date(activeReview.date).toLocaleDateString()}
          </div>
        </Modal>
      )}

      {lightboxIndex != null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close image"
          >
            <X className="h-5 w-5" />
          </button>
          {gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIndex((i) => (i! - 1 + gallery.length) % gallery.length)
                }}
                className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxIndex((i) => (i! + 1) % gallery.length)
                }}
                className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label="Next image"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <img
            src={gallery[lightboxIndex]}
            alt=""
            className="max-h-full max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </PageShell>
  )
}

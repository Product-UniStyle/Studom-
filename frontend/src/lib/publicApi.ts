const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '')

async function publicFetch(path: string) {
  const res = await fetch(`${API_URL}${path}`)
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export interface PublicUniversityListItem {
  _id: string
  slug?: string
  name: string
  city?: string
  country?: string
  type: string
  image?: string
  logo?: string
  qsRank?: number
  costOfLiving?: number
  studentPopulation?: number
  origin?: string
  aggregateRating?: number
  aggregateReviewCount?: number
  performance?: string
  qsRankText?: string
  tuitionFees?: string
  studentFacultyRatio?: string
  internationalStudentPercent?: number
  scholarships?: boolean
  // Only sent when the list was requested with a `ranking`. Null means the
  // place has no marks for that ranking yet.
  score?: number | null
  position?: number | null
  label?: string | null
}

/** Colleges are searched and applied to together with universities. */
export const UNIVERSITY_AND_COLLEGE = 'University,College'

export type RankingFilter =
  | 'all'
  | 'qsRanking'
  | 'performance'
  | 'tuitionFees'
  | 'studentPopulation'
  | 'studentFacultyRatio'
  | 'internationalStudents'
  | 'scholarships'
  | 'ratingsReviews'

export interface PublicUniversityListResponse {
  items: PublicUniversityListItem[]
  total: number
  page: number
  limit: number
}

export async function listPublicUniversities(params: {
  search?: string
  type?: string
  city?: string
  country?: string
  fieldOfStudy?: string
  grade?: string
  mode?: string
  sort?: string
  ranking?: RankingFilter
  page?: number
  limit?: number
}): Promise<PublicUniversityListResponse> {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.type) query.set('type', params.type)
  if (params.city) query.set('city', params.city)
  if (params.country) query.set('country', params.country)
  if (params.fieldOfStudy) query.set('fieldOfStudy', params.fieldOfStudy)
  if (params.grade) query.set('grade', params.grade)
  if (params.mode) query.set('mode', params.mode)
  if (params.sort) query.set('sort', params.sort)
  if (params.ranking) query.set('ranking', params.ranking)
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  return publicFetch(`/api/public/universities?${query.toString()}`)
}

export interface PublicUniversityFacets {
  countries: string[]
  cities: string[]
  fieldsOfStudy: string[]
  grades: string[]
}

export async function getPublicUniversityFacets(params: {
  type?: string
  country?: string
}): Promise<PublicUniversityFacets> {
  const query = new URLSearchParams()
  if (params.type) query.set('type', params.type)
  if (params.country) query.set('country', params.country)
  return publicFetch(`/api/public/universities/facets?${query.toString()}`)
}

export interface PublicUniversityDetail extends PublicUniversityListItem {
  area?: string
  course?: string
  uaeRank?: number
  uaeScore?: number
  overallScore?: number
  latitude?: number
  longitude?: number
  googleMapLink?: string
  costOfLiving?: number
  studentPopulation?: number
  fieldsOfStudy?: string[]
  board?: string
  grade?: string
  subjects?: string[]
  performance?: string
  locality?: string
  mode?: string
  detail?: {
    gallery?: string[]
    about?: string[]
    website?: string
    poc?: { name?: string; address?: string; email?: string; phone?: string; fax?: string }
  }
  inclusions?: { _id: string; label: string; icon?: string }[]
  essayQuestions?: { _id?: string; question: string }[]
}

export async function getPublicUniversity(id: string): Promise<PublicUniversityDetail> {
  return publicFetch(`/api/public/universities/${id}`)
}

export interface PublicUniversityReview {
  _id: string
  reviewerName: string
  text: string
  date: string
  rating?: number
  platform?: string
  reviewerMeta?: string
  reviewerAvatar?: string
}

export async function listPublicUniversityReviews(
  id: string
): Promise<{ items: PublicUniversityReview[]; total: number }> {
  return publicFetch(`/api/public/universities/${id}/reviews`)
}

export interface PublicArticleListItem {
  _id: string
  slug?: string
  title: string
  coverImage?: string
  author?: string
  source?: string
  destination?: string
  publishedDate?: string
  type?: string
  readingMinutes: number
}

export interface PublicArticleListResponse {
  items: PublicArticleListItem[]
  total: number
  page: number
  limit: number
}

export interface PublicArticleSection {
  order: number
  title?: string
  image?: string
  content: string
}

export interface PublicArticleDetail extends PublicArticleListItem {
  content: string
  sourceLink?: string
  sections: PublicArticleSection[]
  universityIds?: { _id: string; name: string }[]
}

interface ArticleListParams {
  search?: string
  type?: string
  destination?: string
  sort?: 'latest' | 'oldest'
  page?: number
  limit?: number
}

function buildArticleQuery(params: ArticleListParams): string {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.type) query.set('type', params.type)
  if (params.destination) query.set('destination', params.destination)
  if (params.sort) query.set('sort', params.sort)
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  return query.toString()
}

export function listPublicNews(params: ArticleListParams): Promise<PublicArticleListResponse> {
  return publicFetch(`/api/public/news?${buildArticleQuery(params)}`)
}

export function getPublicNewsCategories(): Promise<{ categories: string[] }> {
  return publicFetch('/api/public/news/categories')
}

export function getPublicNewsArticle(id: string): Promise<PublicArticleDetail> {
  return publicFetch(`/api/public/news/${id}`)
}

export function listPublicBlogs(params: ArticleListParams): Promise<PublicArticleListResponse> {
  return publicFetch(`/api/public/blogs?${buildArticleQuery(params)}`)
}

export function getPublicBlogCategories(): Promise<{ categories: string[] }> {
  return publicFetch('/api/public/blogs/categories')
}

export function getPublicBlogLocations(): Promise<{ locations: string[] }> {
  return publicFetch('/api/public/blogs/locations')
}

export function getPublicBlogPost(id: string): Promise<PublicArticleDetail> {
  return publicFetch(`/api/public/blogs/${id}`)
}

export interface ContributorApplicationInput {
  universityId: string
  name: string
  email: string
  courseOfStudy?: string
  yearOfStudy?: string
  expectedGraduationYear?: string
  reason?: string
  proof?: File
}

export async function submitContributorApplication(input: ContributorApplicationInput): Promise<void> {
  const formData = new FormData()
  formData.append('universityId', input.universityId)
  formData.append('name', input.name)
  formData.append('email', input.email)
  if (input.courseOfStudy) formData.append('courseOfStudy', input.courseOfStudy)
  if (input.yearOfStudy) formData.append('yearOfStudy', input.yearOfStudy)
  if (input.expectedGraduationYear) formData.append('expectedGraduationYear', input.expectedGraduationYear)
  if (input.reason) formData.append('reason', input.reason)
  if (input.proof) formData.append('proof', input.proof)

  const res = await fetch(`${API_URL}/api/public/contributors`, {
    method: 'POST',
    body: formData,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Submission failed')
}

export type PublicEventMode = 'In-person' | 'Online'

export interface PublicEventListItem {
  _id: string
  slug?: string
  title: string
  coverImage?: string
  date: string
  time?: string
  mode: PublicEventMode
  category?: string
  venue?: string
  registrationDeadline?: string
  universityId?: { _id: string; slug?: string; name: string }
}

export interface PublicEventListResponse {
  items: PublicEventListItem[]
  total: number
  page: number
  limit: number
}

export interface PublicEventExpectation {
  icon?: string
  text: string
}

export interface PublicEventDetail extends PublicEventListItem {
  venueAddress?: string
  latitude?: number
  longitude?: number
  language?: string
  price?: string
  seatsInfo?: string
  aboutDescription?: string
  whatToExpect: PublicEventExpectation[]
  whoCanAttend?: string
  whatToBring?: string
  registrationInfo?: string
  organiserContactEmail?: string
  organiserContactPhone?: string
  universityId?: { _id: string; slug?: string; name: string; city?: string; country?: string }
}

export function listPublicEvents(params: {
  search?: string
  category?: string
  status?: 'upcoming' | 'past' | 'all'
  sort?: 'oldest'
  page?: number
  limit?: number
}): Promise<PublicEventListResponse> {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.category) query.set('category', params.category)
  if (params.status) query.set('status', params.status)
  if (params.sort) query.set('sort', params.sort)
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  return publicFetch(`/api/public/events?${query.toString()}`)
}

export function getPublicEventCategories(): Promise<{ categories: string[] }> {
  return publicFetch('/api/public/events/categories')
}

export function getPublicEvent(id: string): Promise<PublicEventDetail> {
  return publicFetch(`/api/public/events/${id}`)
}

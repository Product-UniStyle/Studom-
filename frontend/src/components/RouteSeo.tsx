import { useLocation } from 'react-router-dom'
import { usePageSeo } from '../lib/seo'

const PAGES: Record<string, [title: string, description: string]> = {
  '/': [
    "Studom | Find and Apply to Universities and Schools in the UAE",
    "Search universities, schools, colleges and tuition centres in the UAE. Compare rankings, fees and reviews, then apply online with Studom.",
  ],
  '/search': [
    "Search Universities, Schools and Tuition Centres",
    "Compare universities, colleges, schools and tuition centres in the UAE by location, field of study, ranking and fees.",
  ],
  '/news': [
    "Education News for Students",
    "The latest news about universities, schools and student life in the UAE.",
  ],
  '/blog': [
    "Student Guides and Advice",
    "Guides and advice for students on choosing a university, applying and studying in the UAE.",
  ],
  '/events': [
    "University Events and Open Days",
    "Find open days, fairs and events held by universities and schools in the UAE.",
  ],
  '/faqs': [
    "Frequently Asked Questions",
    "Answers to common questions about searching for universities and schools and applying with Studom.",
  ],
  '/privacy': [
    "Privacy Policy",
    "How Studom collects, uses and protects your personal information.",
  ],
  '/terms': [
    "Terms and Conditions",
    "The terms for using the Studom website and services.",
  ],
  '/student/signup': [
    "Create a Student Account",
    "Create a free Studom account to save universities, build your profile and apply online.",
  ],
  '/student/login': [
    "Student Login",
    "Log in to your Studom student account.",
  ],
  '/institution/signup': [
    "Register Your Institution",
    "Create a Studom account for your university, school or tuition centre.",
  ],
  '/institution/login': [
    "Institution Login",
    "Log in to your Studom institution account.",
  ],
}

const DEFAULT = PAGES['/']

/** Titles for the fixed pages. Detail pages set their own once their data has loaded. */
export default function RouteSeo() {
  const { pathname } = useLocation()
  const [title, description] = PAGES[pathname.replace(/\/+$/, '') || '/'] ?? DEFAULT
  usePageSeo(title, description)
  return null
}

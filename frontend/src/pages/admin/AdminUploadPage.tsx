import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadCloud, LogOut, Landmark, Newspaper, Users, CalendarDays, MessageSquare, Menu, X } from 'lucide-react'
import {
  clearAdminToken,
  getAdminToken,
  getAdminRole,
  importMainSheet,
  importPocSheet,
  importReviewsSheet,
  importEssayQuestionsSheet,
  importAiSheet,
} from '../../lib/adminApi'
import AdminUniversityTable from './AdminUniversityTable'
import AdminImportModal from './AdminImportModal'
import AdminArticlesTab from './AdminArticlesTab'
import AdminEventsTab from './AdminEventsTab'
import AdminUsersTab from './AdminUsersTab'
import AdminReviewsTab from './AdminReviewsTab'

type ImportKind = 'main' | 'poc' | 'reviews' | 'essayQuestions' | 'ai'
type Tab = 'university' | 'articles' | 'events' | 'reviews' | 'users'

export default function AdminUploadPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('university')
  const [activeImport, setActiveImport] = useState<ImportKind | null>(null)
  const [tableRefreshKey, setTableRefreshKey] = useState(0)
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    if (!getAdminToken()) navigate('/admin/login', { replace: true })
  }, [navigate])

  function handleLogout() {
    clearAdminToken()
    navigate('/admin/login', { replace: true })
  }

  const isAdmin = getAdminRole() === 'admin'

  const tabs: { key: Tab; label: string; icon: typeof Landmark }[] = [
    { key: 'university', label: 'University', icon: Landmark },
    { key: 'articles', label: 'News & Blogs', icon: Newspaper },
    { key: 'events', label: 'Events', icon: CalendarDays },
    { key: 'reviews', label: 'Reviews', icon: MessageSquare },
    ...(isAdmin ? [{ key: 'users' as const, label: 'Users', icon: Users }] : []),
  ]

  return (
    <div className="min-h-screen bg-gray-50 font-admin">
      <header className="border-b border-gray-200 bg-white px-5 py-4 sm:px-8 sm:py-6">
        <div className="flex items-center gap-4">
          <button onClick={() => setNavOpen(true)} aria-label="Open menu" className="text-black hover:opacity-75">
            <Menu className="h-6 w-6" />
          </button>
          <h1 className="text-lg font-semibold text-black">STUDOM ADMIN</h1>
        </div>
      </header>

      {navOpen && (
        <div className="fixed inset-0 z-50 flex" onClick={() => setNavOpen(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="relative flex h-full w-72 flex-col bg-white sm:w-80" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-gray-200 p-4">
              <h2 className="text-lg font-semibold text-black">STUDOM ADMIN</h2>
              <button onClick={() => setNavOpen(false)} aria-label="Close menu" className="text-gray-500 hover:text-black">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => { setTab(t.key); setNavOpen(false) }}
                  className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                    tab === t.key ? 'bg-brand-blue text-white' : 'text-gray-600 hover:bg-gray-50 hover:text-black'
                  }`}
                >
                  <t.icon className="h-4 w-4" /> {t.label}
                </button>
              ))}
            </nav>
            <div className="flex items-center justify-between gap-3 border-t border-gray-200 p-4">
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium capitalize text-gray-600">
                {getAdminRole()}
              </span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-black"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        {tab === 'university' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold text-black">UNIVERSITY DATA UPLOAD</h2>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => setActiveImport('main')}
                  className="flex items-center gap-1.5 rounded-lg bg-brand-blue px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-blue/90"
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Import MAIN Sheet
                </button>
                <button
                  onClick={() => setActiveImport('poc')}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Import POC
                </button>
                <button
                  onClick={() => setActiveImport('reviews')}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Import Reviews
                </button>
                <button
                  onClick={() => setActiveImport('essayQuestions')}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Import Essay Questions
                </button>
                <button
                  onClick={() => setActiveImport('ai')}
                  className="flex items-center gap-1.5 rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
                >
                  <UploadCloud className="h-3.5 w-3.5" /> Import AI Ranking
                </button>
              </div>
            </div>

            <AdminUniversityTable refreshKey={tableRefreshKey} />
          </>
        )}

        {tab === 'articles' && <AdminArticlesTab />}
        {tab === 'events' && <AdminEventsTab />}
        {tab === 'reviews' && <AdminReviewsTab />}
        {tab === 'users' && isAdmin && <AdminUsersTab />}
      </main>

      {activeImport === 'main' && (
        <AdminImportModal
          title="Import MAIN Sheet"
          description={
            <>
              Upload a workbook containing a <code>MAIN</code> tab. Its rows are imported into
              the University collection, matched by each row's sheet ID so re-uploads update
              existing records instead of duplicating them.
            </>
          }
          importFn={importMainSheet}
          onClose={() => setActiveImport(null)}
          onImported={() => setTableRefreshKey((k) => k + 1)}
        />
      )}

      {activeImport === 'poc' && (
        <AdminImportModal
          title="Import POC Sheet"
          description={
            <>
              Upload a workbook containing a <code>POC</code> tab. Each row is matched to its
              university by the shared sheet ID and fills in the area, POC name, address, email,
              phone, and fax — this only works after a MAIN sheet has been imported first.
            </>
          }
          importFn={importPocSheet}
          onClose={() => setActiveImport(null)}
          onImported={() => setTableRefreshKey((k) => k + 1)}
        />
      )}

      {activeImport === 'reviews' && (
        <AdminImportModal
          title="Import Reviews Sheet"
          description={
            <>
              Upload a workbook containing a <code>Reviews</code> tab. Each review is matched to
              its university by the shared sheet ID, so this only works after a MAIN sheet has
              been imported first. Re-uploads update existing reviews instead of duplicating them.
            </>
          }
          importFn={importReviewsSheet}
          onClose={() => setActiveImport(null)}
          onImported={() => setTableRefreshKey((k) => k + 1)}
        />
      )}

      {activeImport === 'essayQuestions' && (
        <AdminImportModal
          title="Import Essay Questions Sheet"
          description={
            <>
              Upload a workbook containing an <code>Essay Questions</code> tab (columns: <code>ID</code>,{' '}
              <code>Question ID</code>, <code>Question</code> — one row per question, multiple rows per
              university). Matched to its university by the shared sheet ID, so this only works after a MAIN
              sheet has been imported first. <code>Question ID</code> just needs to be unique within that
              university's own rows (e.g. 1, 2, 3) — re-uploads use it to update that question in place
              instead of duplicating it, and never touch questions added manually in the university edit
              form.
            </>
          }
          importFn={importEssayQuestionsSheet}
          onClose={() => setActiveImport(null)}
          onImported={() => setTableRefreshKey((k) => k + 1)}
        />
      )}

      {activeImport === 'ai' && (
        <AdminImportModal
          title="Import AI Ranking Sheet"
          description={
            <>
              Upload the Studom AI Algorithm Sheet. It reads the <code>RawData(All)</code> tab and the
              three <code>Normalised value</code> tabs, and saves each place's marks for search ranking.
              Only places already on the website are updated. Names, photos and reviews are not changed.
            </>
          }
          importFn={importAiSheet}
          onClose={() => setActiveImport(null)}
          onImported={() => setTableRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  )
}

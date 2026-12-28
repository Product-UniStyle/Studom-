import { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * First page, last page, and the current page with its neighbours, for example
 * 1 ... 4 5 6 ... 11. Near either end, the five pages at that end are shown.
 */
function getVisiblePages(page: number, totalPages: number): number[] {
  const isShown = (n: number) =>
    n === 1 ||
    n === totalPages ||
    Math.abs(n - page) <= 1 ||
    (page <= 4 && n <= 5) ||
    (page >= totalPages - 3 && n >= totalPages - 4)

  // Dots that would hide only one number are replaced by that number.
  return Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => isShown(n) || (isShown(n - 1) && isShown(n + 1))
  )
}

export default function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (p: number) => void
}) {
  const pages = useMemo(() => getVisiblePages(page, totalPages), [page, totalPages])

  return (
    <div className="mt-10 flex items-center justify-center gap-1 sm:gap-2">
      <button
        onClick={() => onChange(Math.max(1, page - 1))}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((n, i) => (
        <span key={n} className="flex items-center gap-1 sm:gap-2">
          {i > 0 && n - pages[i - 1] > 1 && (
            <span className="text-gray-400">...</span>
          )}
          <button
            onClick={() => onChange(n)}
            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium ${
              n === page
                ? 'bg-red-500 text-white'
                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {n}
          </button>
        </span>
      ))}
      <button
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-500 hover:bg-gray-50"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}

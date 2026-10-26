import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { listUniversities } from '../../lib/adminApi'
import type { UniversityListItem } from '../../lib/adminApi'
import TextField from '../../components/form/TextField'

interface UniversityPickerProps {
  name: string
  label?: string
  defaultValue?: { _id: string; name: string }
  required?: boolean
}

export default function UniversityPicker({ name, label = 'Host University', defaultValue, required }: UniversityPickerProps) {
  const [query, setQuery] = useState(defaultValue?.name || '')
  const [selectedId, setSelectedId] = useState(defaultValue?._id || '')
  const [results, setResults] = useState<UniversityListItem[]>([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open || !query.trim() || query === defaultValue?.name) {
      setResults([])
      return
    }
    const t = setTimeout(() => {
      listUniversities({ search: query, limit: 8 })
        .then((res) => setResults(res.items))
        .catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(t)
  }, [query, open, defaultValue?.name])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function select(u: UniversityListItem) {
    setSelectedId(u._id)
    setQuery(u.name)
    setOpen(false)
  }

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name={name} value={selectedId} required={required} />
      <div className="relative">
        <TextField
          label={label}
          required={required}
          icon={<Search className="h-4 w-4" />}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setSelectedId('')
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search for a university..."
        />
      </div>

      {open && results.length > 0 && (
        <div className="absolute top-full z-30 mt-2 max-h-60 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
          {results.map((u) => (
            <button
              key={u._id}
              type="button"
              onClick={() => select(u)}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-blue-50 hover:text-brand-blue"
            >
              <span className="font-medium text-gray-900">{u.name}</span>
              <span className="ml-2 text-xs text-gray-400">{u.city}</span>
            </button>
          ))}
        </div>
      )}
      {!selectedId && query && !open && (
        <p className="mt-1 text-xs text-red-600">Select a university from the search results.</p>
      )}
    </div>
  )
}

import Modal from '../../components/ui/Modal'
import type { RankedPlace, RankingFilterInfo, RankingResponse } from '../../lib/adminApi'

interface RankingCalculationModalProps {
  place: RankedPlace
  ranking: RankingResponse
  filter: RankingFilterInfo
  /** Where the place's position counts, for example "Dubai". */
  area: string
  onSelectFilter: (key: string) => void
  onClose: () => void
}

const format = (n: number, decimals = 2) => String(Number(n.toFixed(decimals)))

function formatScore(score: number | null): string {
  return score === null ? 'No score' : `${score.toFixed(2)} / 10`
}

export default function RankingCalculationModal({
  place,
  ranking,
  filter,
  area,
  onSelectFilter,
  onClose,
}: RankingCalculationModalProps) {
  const steps = Object.entries(filter.formula).map(([key, percent]) => {
    const mark = place.weight[key] ?? null
    return { key, percent, mark, points: mark === null ? null : (mark * percent) / 100 }
  })
  const used = steps.filter((s) => s.mark !== null)
  const percentUsed = used.reduce((sum, s) => sum + s.percent, 0)
  const totalPoints = used.reduce((sum, s) => sum + (s.points ?? 0), 0)
  const missing = steps.filter((s) => s.mark === null)

  const { score, label } = place.scores[filter.key]
  const otherMarks = ranking.marks.filter((key) => !(key in filter.formula))

  return (
    <Modal title={place.name} onClose={onClose} maxWidthClassName="max-w-3xl">
      <p className="text-sm text-gray-500">
        {place.type} · {place.city}, {place.country}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-blue-50 p-4">
          <div className="text-xs text-gray-500">Score for {filter.name}</div>
          <div className="mt-1 text-xl font-semibold text-black">{formatScore(score)}</div>
        </div>
        <div className="rounded-lg bg-gray-50 p-4">
          <div className="text-xs text-gray-500">Label</div>
          <div className="mt-1 text-xl font-semibold text-black">{label ?? '-'}</div>
        </div>
        <div className="rounded-lg bg-gray-50 p-4">
          <div className="text-xs text-gray-500">Rank in {area}</div>
          <div className="mt-1 text-xl font-semibold text-black">
            {place.position === null ? '-' : `#${place.position}`}
          </div>
        </div>
      </div>

      <h3 className="mt-8 font-semibold text-black">1. How the score is calculated</h3>
      <p className="mt-1 text-sm text-gray-500">Each mark out of 10 × its percentage = points.</p>
      <div className="mt-3 overflow-x-auto rounded-lg border border-gray-100">
        <table className="w-full min-w-[540px] text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">What is checked</th>
              <th className="px-4 py-2.5 font-medium">On the website</th>
              <th className="px-4 py-2.5 text-right font-medium">Mark</th>
              <th className="px-4 py-2.5 text-right font-medium">Percentage</th>
              <th className="px-4 py-2.5 text-right font-medium">Points</th>
            </tr>
          </thead>
          <tbody>
            {steps.map((s) => (
              <tr key={s.key} className={`border-t border-gray-100 ${s.mark === null ? 'text-gray-400' : 'text-gray-800'}`}>
                <td className="px-4 py-2.5 font-medium">{ranking.markNames[s.key]}</td>
                <td className="px-4 py-2.5">{place.values[s.key] ?? '-'}</td>
                <td className="px-4 py-2.5 text-right">{s.mark === null ? 'No mark' : format(s.mark)}</td>
                <td className="px-4 py-2.5 text-right">{s.percent}%</td>
                <td className="px-4 py-2.5 text-right">{s.points === null ? 'Left out' : s.points.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
          {used.length > 0 && (
            <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold text-black">
              <tr>
                <td className="px-4 py-2.5" colSpan={3}>
                  Total
                </td>
                <td className="px-4 py-2.5 text-right">{percentUsed}%</td>
                <td className="px-4 py-2.5 text-right">{totalPoints.toFixed(3)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="mt-3 rounded-lg bg-gray-50 p-4 text-sm leading-6 text-gray-700">
        {used.length === 0 ? (
          <p>This place has none of the marks for this filter, so it has no score and is listed last.</p>
        ) : (
          <>
            <p className="break-words">
              {used.map((s) => `(${format(s.mark ?? 0)} × ${s.percent}%)`).join(' + ')} = {totalPoints.toFixed(3)}
            </p>
            {missing.length > 0 && (
              <p className="mt-2">
                No mark for {missing.map((s) => ranking.markNames[s.key]).join(', ')}, so only {percentUsed}% was used.
                To keep it fair, the total is divided by {percentUsed}%: {totalPoints.toFixed(3)} ÷{' '}
                {format(percentUsed / 100, 4)} = {score?.toFixed(2)}
              </p>
            )}
            <p className="mt-2 font-semibold text-black">
              Final score: {formatScore(score)} → {label}
            </p>
          </>
        )}
      </div>

      <h3 className="mt-8 font-semibold text-black">2. Scores for every filter</h3>
      <p className="mt-1 text-sm text-gray-500">Click one to see its calculation.</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {ranking.filters.map((f) => {
          const result = place.scores[f.key]
          const active = f.key === filter.key
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectFilter(f.key)}
              className={`rounded-lg border p-3 text-left text-sm ${
                active ? 'border-brand-blue bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-medium text-black">{f.name}</span>
                <span className="shrink-0 text-gray-800">{result.score === null ? '-' : result.score.toFixed(2)}</span>
              </span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-gray-100">
                <span
                  className="block h-full rounded-full bg-brand-blue"
                  style={{ width: `${(result.score ?? 0) * 10}%` }}
                />
              </span>
              <span className="mt-1.5 block text-xs text-gray-500">{result.label ?? 'No score'}</span>
            </button>
          )
        })}
      </div>

      {otherMarks.length > 0 && (
        <>
          <h3 className="mt-8 font-semibold text-black">3. Marks not used in {filter.name}</h3>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {otherMarks.map((key) => (
              <div key={key} className="rounded-lg bg-gray-50 p-3">
                <div className="text-xs text-gray-500">{ranking.markNames[key]}</div>
                <div className="mt-1 text-sm font-semibold text-black">
                  {place.weight[key] == null ? 'No mark' : `${format(place.weight[key])} / 10`}
                </div>
                <div className="mt-0.5 break-words text-xs text-gray-400">{place.values[key] ?? '-'}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </Modal>
  )
}

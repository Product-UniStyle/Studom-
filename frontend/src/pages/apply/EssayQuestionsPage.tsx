import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import PageShell from '../../components/layout/PageShell'
import TextArea from '../../components/form/TextArea'
import { useApplyFlow } from '../../context/ApplyFlowContext'

export default function EssayQuestionsPage() {
  const { essays, essaysLoading, updateEssay, profileCompletion, profileCompleted, firstIncompleteStep } =
    useApplyFlow()
  const navigate = useNavigate()

  return (
    <PageShell hideFooter>
      <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-[6.5rem] py-10">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
          <div>
            <h1 className="font-script text-2xl uppercase sm:text-3xl text-brand-blue">
              Additional Essay Questions
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Answer the questions below. Each response will only be shared
              with the universities and colleges listed next to the question.
            </p>
          </div>
          <span className="whitespace-nowrap rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-brand-blue">
            {essays.length} questions
          </span>
        </div>

        <div className="mt-8 space-y-8 rounded-2xl border border-gray-200 p-5 sm:p-8">
          {essaysLoading ? (
            <p className="text-sm text-gray-400">Loading essay questions...</p>
          ) : essays.length === 0 ? (
            <p className="text-sm text-gray-400">
              None of your selected universities or colleges require additional essay questions.
            </p>
          ) : (
            essays.map((q) => (
              <div key={q.id}>
                <label className="text-sm font-semibold text-black">
                  {q.question}{' '}
                  <span className="font-normal text-blue-500">
                    ({q.universityName})
                  </span>
                </label>
                <TextArea
                  rows={4}
                  value={q.answer}
                  onChange={(e) => updateEssay(q.id, e.target.value)}
                  className="mt-2"
                />
              </div>
            ))
          )}
        </div>

        <div className="mt-6 rounded-2xl border border-gray-200 p-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold uppercase text-black">Student Profile</div>
            <span
              className={`text-sm font-semibold ${profileCompleted ? 'text-green-600' : 'text-red-500'}`}
            >
              {profileCompletion}% complete
            </span>
          </div>
          {profileCompleted ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 shrink-0 text-green-500" />
                <div>
                  <div className="text-sm font-medium text-black">
                    Profile completed
                  </div>
                  <div className="text-sm text-gray-500">
                    Your student profile is ready to be shared with selected
                    universities and colleges.
                  </div>
                </div>
              </div>
              <Link
                to="/profile/build"
                className="shrink-0 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-black hover:bg-gray-50"
              >
                Edit Profile
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <XCircle className="h-6 w-6 shrink-0 text-red-500" />
                <div className="text-sm text-gray-600">
                  Your profile is incomplete. Please complete it before you can
                  review and submit your applications.
                </div>
              </div>
              <Link
                to="/profile/build"
                state={{ step: firstIncompleteStep || 1 }}
                className="shrink-0 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-black hover:bg-gray-50"
              >
                Complete Your Profile
              </Link>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate('/apply/select')}
            className="rounded-full border border-gray-300 px-6 py-2.5 text-sm font-medium text-black hover:bg-gray-50"
          >
            Back
          </button>
          <button
            onClick={() => navigate('/apply/review')}
            disabled={!profileCompleted}
            className="rounded-full bg-brand-blue px-8 py-3 text-sm font-semibold text-white hover:bg-brand-blue/90 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-brand-blue"
          >
            Review Application
          </button>
        </div>
      </div>
    </PageShell>
  )
}

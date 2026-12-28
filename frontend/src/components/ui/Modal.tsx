import { X } from 'lucide-react'
import type { ReactNode } from 'react'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  maxWidthClassName?: string
  centerTitle?: boolean
  uppercaseTitle?: boolean
}

export default function Modal({
  title,
  onClose,
  children,
  maxWidthClassName = 'max-w-4xl',
  centerTitle = false,
  uppercaseTitle = false,
}: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
      <div
        className={`max-h-[90vh] w-full ${maxWidthClassName} overflow-y-auto rounded-2xl bg-white shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`sticky top-0 z-40 flex items-center border-b border-gray-100 bg-white px-4 py-4 sm:px-6 ${
            centerTitle ? 'justify-center' : 'justify-between'
          }`}
        >
          <h2 className={centerTitle ? 'px-8 text-center text-lg font-semibold uppercase text-black' : `text-lg font-semibold text-black${uppercaseTitle ? ' uppercase' : ''}`}>{title}</h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className={`text-gray-400 hover:text-black ${centerTitle ? 'absolute right-4 sm:right-6 top-1/2 -translate-y-1/2' : ''}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  )
}

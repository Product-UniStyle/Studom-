import { Link } from 'react-router-dom'
import { Globe } from 'lucide-react'

function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M13.5 21v-7.5h2.5l.5-3H13.5V8.5c0-.9.25-1.5 1.53-1.5H16.5V4.35C16.2 4.31 15.2 4.22 14 4.22c-2.44 0-4.11 1.49-4.11 4.22V10.5H7.5v3H9.89V21h3.61Z" />
    </svg>
  )
}
function TwitterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.9 3H21l-6.44 7.36L22 21h-6.14l-4.8-6.28L5.6 21H3.5l6.9-7.88L2.5 3h6.3l4.34 5.74L18.9 3Zm-1.08 16.2h1.17L7.24 4.7H6l11.82 14.5Z" />
    </svg>
  )
}
function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="w-full bg-black text-white">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 xl:px-[6.5rem] py-14">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div>
            <img src="/logo.png" alt="Studom" className="h-12 w-auto" />
            <div className="mt-4 max-w-xs font-footerAddress text-sm leading-relaxed text-gray-300">
              {/* Studom
              <br /> */}
              {/* BIZ Nest Co-Working, Sunteck Kanaka Park,
              <br />
              Panjim, Goa - India 403001
              <br /> */}
              {/* response@studom.com */}
            </div>
          </div>

          <div className="flex gap-16 font-footerNav font-extralight">
            <div className="flex flex-col gap-4 text-sm text-gray-200">
              <span>ABOUT</span>
              <span>CAREER</span>
              <Link to="/faqs">FAQS</Link>
            </div>
            <div className="flex flex-col gap-4 text-sm text-gray-200">
              <Link to="/privacy">PRIVACY</Link>
              <Link to="/terms">T&amp;C</Link>
              <span>CONTACT</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-800">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 xl:px-[6.5rem] py-6 text-center font-footerNav font-extralight">
          <p className="text-sm text-gray-300">
            © Copyright 2026-27 STUDOM – All Rights Reserved.
          </p>
          {/* <p className="mt-1 text-sm text-gray-500">Your paragraph text</p> */}
        </div>
      </div>

      <div className="border-t border-gray-800">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-5 sm:px-8 xl:px-[6.5rem] py-4 font-footerNav text-xs font-extralight text-gray-400 lg:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link to="/privacy">Privacy</Link>
            <span>·</span>
            <Link to="/terms">Terms</Link>
            <span>·</span>
            <span>Sitemap</span>
            <span>·</span>
            <span>Company details</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Globe className="h-3.5 w-3.5" /> English (IN)
            </span>
            <span className="rounded border border-gray-600 px-1.5 py-0.5">₹ INR</span>
            <FacebookIcon className="h-3.5 w-3.5" />
            <TwitterIcon className="h-3.5 w-3.5" />
            <InstagramIcon className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>
    </footer>
  )
}

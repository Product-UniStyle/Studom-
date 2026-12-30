// Writes public/sitemap.xml from the live catalogue. Runs before every build.
// If the server cannot be reached, the existing sitemap is kept and the build goes on.
import { writeFileSync } from 'node:fs'

const SITE = 'https://studom-fe.vercel.app'
const API = 'https://studom-be.vercel.app'
const PAGES = ['/', '/search', '/news', '/blog', '/events', '/faqs', '/privacy', '/terms']
const file = new URL('../public/sitemap.xml', import.meta.url)

async function getJson(path) {
  const res = await fetch(API + path, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`${path} answered ${res.status}`)
  return res.json()
}

async function getAll(apiPath, sitePath) {
  const paths = []
  for (let page = 1; ; page++) {
    const { items, total } = await getJson(`${apiPath}?limit=50&page=${page}`)
    paths.push(...items.map((item) => `${sitePath}/${encodeURIComponent(item.slug || item._id)}`))
    if (items.length === 0 || paths.length >= total) return paths
  }
}

async function getDetailPaths() {
  const lists = await Promise.all([
    getAll('/api/public/universities', '/universities'),
    getAll('/api/public/news', '/news'),
    getAll('/api/public/blogs', '/blog'),
    getAll('/api/public/events', '/events'),
  ])
  return lists.flat()
}

const escapeXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

try {
  const paths = [...new Set([...PAGES, ...(await getDetailPaths())])]
  const urls = paths.map((p) => `  <url><loc>${escapeXml(SITE + p)}</loc></url>`).join('\n')
  writeFileSync(
    file,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  )
  console.log(`Sitemap written: ${paths.length} pages`)
} catch (err) {
  console.warn(`Sitemap not updated, keeping the old one: ${err.message}`)
}

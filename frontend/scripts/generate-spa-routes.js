import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDir = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.join(projectDir, '..', 'dist')
const entryPath = path.join(distDir, 'index.html')
const entryHtml = await readFile(entryPath, 'utf8')

// Some static hosts don't have the Render rewrite rule applied immediately.
// Publish an index document at each fixed React route so hard refreshes still
// boot the SPA and let React Router select the page.
const routes = [
  'login',
  'register',
  'verify-email',
  'forgot-password',
  'reset-password',
  'admin/login',
  'admin/dashboard',
  'dashboard',
  'resources',
  'my-requests',
  'academics',
  'lost-found',
  'what-if',
  'feed',
  'events',
  'study-groups',
  'messages',
  'profile',
  'settings',
]

await Promise.all(routes.map(async (route) => {
  const routeDir = path.join(distDir, route)
  await mkdir(routeDir, { recursive: true })
  await writeFile(path.join(routeDir, 'index.html'), entryHtml)
}))

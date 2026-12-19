import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { createServer } from 'vite'
import { buildApp } from '../../backend/src/app.js'

const host = '127.0.0.1'
const port = Number(process.env.TIMERO_ISOLATED_PORT || 5174)
const origin = `http://${host}:${port}`
const root = fileURLToPath(new URL('../', import.meta.url))
const localMember = {
  gdgMemberId: 'dev-tech-member',
  publicId: 'dev-tech',
  displayName: 'Timero Test Member',
  departmentCode: 'tech',
  eligible: true,
}

function isolatedDatabase() {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../../backend/.env', import.meta.url)))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  let url
  try { url = new URL(process.env.DATABASE_URL) } catch {}
  if (!url || !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    url.pathname !== '/timero_isolated' || url.search || url.hash) {
    throw new Error('Set backend/.env DATABASE_URL to the local timero_isolated PostgreSQL database.')
  }
  return url.href
}

function isolatedPage(template, token) {
  const html = template.replace('/src/main.jsx', '/test-support/browser-entry.jsx')
    .replace('</head>', `<meta name="timero-isolated-session" content="${token}"></head>`)
  return {
    name: 'timero-isolated-browser',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url, origin).pathname
        if (request.method !== 'GET' || !request.headers.accept?.includes('text/html') ||
          (path !== '/' && path !== '/study' && !path.startsWith('/study/'))) return next()
        if (request.headers.host !== `${host}:${port}`) {
          response.writeHead(403).end()
          return
        }
        server.transformIndexHtml(path, html).then(page => {
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store', 'Content-Security-Policy': "frame-ancestors 'none'" })
          response.end(page)
        }).catch(next)
      })
    },
  }
}

let api
let browser
try {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('Set TIMERO_ISOLATED_PORT to an available port between 1024 and 65535.')
  }
  const databaseUrl = isolatedDatabase()
  const token = randomBytes(32).toString('base64url')
  const userId = 'timero-isolated-browser-fixture'
  api = await buildApp({ databaseUrl, origins: [origin], launchDate: null }, {
    clerk: {
      verify: async request => request.headers.authorization === `Bearer ${token}`
        ? { userId, expiresAt: Date.now() + 60000 } : null,
      profile: async () => ({ displayName: localMember.displayName }),
    },
    membership: async identity => identity.clerkUserId === userId ? localMember : null,
    runWorker: false,
  })
  const endpoint = await api.listen({ host, port: 0 })
  if ((await api.inject('/ready')).statusCode !== 200) {
    throw new Error('PostgreSQL is unavailable or migrations through 008 and the Study Space grants are missing from timero_isolated.')
  }
  const check = await api.inject({
    url: '/api/study-space?zone=Asia%2FRiyadh', headers: { authorization: `Bearer ${token}` },
  })
  if (check.statusCode !== 200) {
    throw new Error('Apply migrations through 008 and the Study Space grants to timero_isolated before opening the browser test.')
  }
  const template = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  browser = await createServer({
    root,
    cacheDir: 'node_modules/.vite-isolated',
    configFile: false,
    envFile: false,
    plugins: [react(), isolatedPage(template, token)],
    server: { host, port, strictPort: true, cors: false, proxy: { '/api': endpoint } },
  })
  await browser.listen()
  console.log(`Isolated Timero test: ${origin}/study/timer`)

  await new Promise(resolve => {
    process.once('SIGINT', resolve)
    process.once('SIGTERM', resolve)
  })
} catch (error) {
  const safe = /^(Set backend\/\.env|Set TIMERO_ISOLATED_PORT|Apply migrations|PostgreSQL is unavailable|Port \d+ is already in use)/.test(error.message)
  console.error(safe ? error.message : 'Could not start the isolated Timero browser test.')
  process.exitCode = 1
} finally {
  await Promise.allSettled([api?.close(), browser?.close()])
}

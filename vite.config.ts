
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import {
  handleArticleAiRequest,
  handleSearchKeywordRequest
} from './server/articleAi.ts'
import { handleViettelTtsRequest } from './server/viettelTts.ts'
import { handleViettelSttRequest } from './server/viettelStt.ts'

const laodongRssProxy: Plugin = {
  name: 'laodong-rss-proxy',

  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url?.startsWith('/api/laodong/rss/')) {
        next()
        return
      }

      try {
        const sourceUrl =
          'https://laodong.vn' +
          req.url.replace(/^\/api\/laodong/, '')

        const headers: Record<string, string> = {
          Accept: 'application/rss+xml, application/xml, text/xml'
        }

        let response = await fetch(sourceUrl, {
          headers,
          signal: AbortSignal.timeout(15000)
        })

        let xml = await response.text()

        if (!/<rss(?:\s|>)/i.test(xml)) {
          const cookie = xml.match(
            /document\.cookie\s*=\s*["'](D1N=[a-f0-9]+)["']/i
          )?.[1]

          if (!cookie) {
            throw new Error(
              'Nguồn không trả về RSS hoặc mẫu cookie D1N đã thay đổi'
            )
          }

          headers.Cookie = cookie

          response = await fetch(sourceUrl, {
            headers,
            signal: AbortSignal.timeout(15000)
          })

          xml = await response.text()
        }

        if (!response.ok) {
          throw new Error(
            `Nguồn trả về HTTP ${response.status}`
          )
        }

        if (!/<rss(?:\s|>)/i.test(xml)) {
          throw new Error(
            'Nguồn vẫn chưa trả về RSS sau khi gửi cookie'
          )
        }

        res.statusCode = 200

        res.setHeader(
          'Content-Type',
          'application/xml; charset=utf-8'
        )

        res.end(xml)
      } catch (error) {
        const message = error instanceof Error
          ? error.message
          : 'Không lấy được RSS'

        console.error('Lỗi RSS Lao Động:', message)

        res.statusCode = 502

        res.setHeader(
          'Content-Type',
          'text/plain; charset=utf-8'
        )

        res.end(message)
      }
    })
  }
}

const laodongArticleProxy: Plugin = {
  name: 'laodong-article-proxy',

  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const requestUrl = new URL(
        req.url ?? '/',
        'http://localhost'
      )

      const isPopularList = requestUrl.pathname === '/api/laodong/doc-nhieu'

      if (!isPopularList && requestUrl.pathname !== '/api/laodong/article') {
        next()
        return
      }

      const sendError = (status: number, message: string) => {
        res.statusCode = status

        res.setHeader(
          'Content-Type',
          'application/json; charset=utf-8'
        )

        res.end(JSON.stringify({ message }))
      }

      if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET')
        sendError(405, 'Endpoint chỉ hỗ trợ GET')
        return
      }

      let sourceUrl: URL

      try {
        sourceUrl = isPopularList
          ? new URL('https://laodong.vn/doc-nhieu')
          : new URL(requestUrl.searchParams.get('url') ?? '')
      } catch {
        sendError(
          400,
          'Thiếu URL bài viết hoặc URL không hợp lệ'
        )
        return
      }

      if (
        sourceUrl.origin !== 'https://laodong.vn' ||
        sourceUrl.username ||
        sourceUrl.password ||
        (!isPopularList && !sourceUrl.pathname.endsWith('.ldo'))
      ) {
        sendError(
          400,
          'Chỉ hỗ trợ URL bài viết HTTPS thuộc laodong.vn'
        )
        return
      }

      sourceUrl.hash = ''

      try {
        const headers: Record<string, string> = {
          Accept: 'text/html'
        }

        let response = await fetch(sourceUrl, {
          headers,
          redirect: 'error',
          signal: AbortSignal.timeout(15000)
        })

        let html = await response.text()

        const cookie = html.match(
          /document\.cookie\s*=\s*["'](D1N=[a-f0-9]+)["']/i
        )?.[1]

        if (cookie) {
          headers.Cookie = cookie

          response = await fetch(sourceUrl, {
            headers,
            redirect: 'error',
            signal: AbortSignal.timeout(15000)
          })

          html = await response.text()
        }

        if (!response.ok) {
          throw new Error(
            `Nguồn trả về HTTP ${response.status}`
          )
        }

        if (/document\.cookie\s*=\s*["']D1N=/i.test(html)) {
          sendError(503, 'Lao Động yêu cầu xác minh cookie để xem nội dung.')
          return
        }

        if (
          !response.headers.get('content-type')
            ?.includes('text/html')
        ) {
          throw new Error('Nguồn không trả về HTML')
        }

        if (!html.trim()) {
          throw new Error('Nội dung HTML rỗng')
        }

        res.statusCode = 200

        res.setHeader(
          'Content-Type',
          'text/html; charset=utf-8'
        )

        res.setHeader(
          'Content-Security-Policy',
          "sandbox; default-src 'none'"
        )

        res.end(html)
      } catch (error) {
        console.error('Lỗi lấy bài Lao Động:', error)

        if (
          error instanceof Error &&
          error.name === 'TimeoutError'
        ) {
          sendError(
            504,
            'Hết thời gian chờ lấy bài viết'
          )
          return
        }

        const message = error instanceof Error
          ? error.message
          : 'Không lấy được bài viết'

        sendError(502, message)
      }
    })
  }
}

const geminiArticleProxy: Plugin = {
  name: 'gemini-article-proxy',

  configureServer(server) {
    const environment = loadEnv(
      server.config.mode,
      server.config.root,
      ''
    )

    server.middlewares.use(async (req, res, next) => {
      const requestUrl = new URL(
        req.url ?? '/',
        'http://localhost'
      )

      if (requestUrl.pathname === '/api/ai/search-keyword') {
        await handleSearchKeywordRequest(
          req,
          res,
          environment.GEMINI_API_KEY,
          environment.GEMINI_MODEL
        )

        return
      }

      if (requestUrl.pathname !== '/api/ai/article') {
        next()
        return
      }

      await handleArticleAiRequest(
        req,
        res,
        environment.GEMINI_API_KEY,
        environment.GEMINI_MODEL
      )
    })
  }
}

const viettelTtsProxy: Plugin = {
  name: 'viettel-tts-proxy',

  configureServer(server) {
    const env = loadEnv(
      server.config.mode,
      server.config.root,
      ''
    )

    server.middlewares.use((req, res, next) => {
      const requestUrl = new URL(
        req.url ?? '/',
        'http://localhost'
      )

      if (requestUrl.pathname !== '/api/tts') {
        next()
        return
      }

      void handleViettelTtsRequest(
        req,
        res,
        env.VIETTEL_AI_TOKEN
      )
    })
  }
}

const viettelSttProxy: Plugin = {
  name: 'viettel-stt-proxy',

  configureServer(server) {
    const env = loadEnv(
      server.config.mode,
      server.config.root,
      ''
    )

    server.middlewares.use((req, res, next) => {
      const requestUrl = new URL(
        req.url ?? '/',
        'http://localhost'
      )

      if (requestUrl.pathname !== '/api/stt') {
        next()
        return
      }

      const token =
        env.VIETTEL_STT_TOKEN ||
        env.VIETTEL_AI_TOKEN

      void handleViettelSttRequest(
        req,
        res,
        token
      )
    })
  }
}

  type DemoUser = {
    id: number
    name: string
    email: string
    salt: string
    passwordHash: string
    avatar?: string
  }

  function createDemoUser(
      id: number,
    name: string,
    email: string,
    password: string,
): DemoUser {
  const salt = randomBytes(16).toString('hex')
  const passwordHash = scryptSync(password, salt, 64).toString('hex')
  return { id, name, email, salt, passwordHash }
}

const demoAvatar = '/image/logo_nlu.webp'

const fakeAuthApi: Plugin = {
  name: 'fake-auth-api',


  configureServer(server) {
    const usersFile = resolve(server.config.root, 'server/data/users.json')

    function readUsers(): DemoUser[] {
      const data = JSON.parse(readFileSync(usersFile, 'utf8')) as {
        users: DemoUser[]
      }
      return data.users
    }

    function saveUsers(users: DemoUser[]) {
      writeFileSync(usersFile, JSON.stringify({ users }, null, 2), 'utf8')
    }

    mkdirSync(dirname(usersFile), { recursive: true })

    if (!existsSync(usersFile)) {
      saveUsers([
        {
          ...createDemoUser(1, 'Test', '3aetest@gmail.com', '12345678'),
          avatar: demoAvatar,
        },
      ])
    }

    server.middlewares.use(async (req, res, next) => {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost')
      const isRegister = pathname === '/api/auth/register'

      if (!isRegister && pathname !== '/api/auth/login') {
        next()
        return
      }

      function sendJson(status: number, data: object) {
        res.statusCode = status
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(JSON.stringify(data))
      }

      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST')
        sendJson(405, { message: 'API chỉ hỗ trợ POST.' })
        return
      }

      let credentials: {
        name?: unknown
        email?: unknown
        password?: unknown
      } | null

      try {
        let body = ''

        for await (const chunk of req) {
          body += String(chunk)

          if (body.length > 4096) {
            sendJson(413, { message: 'Dữ liệu gửi lên quá lớn.' })
            return
          }
        }

        credentials = JSON.parse(body)
      } catch {
        sendJson(400, { message: 'Dữ liệu gửi lên không hợp lệ.' })
        return
      }

      if (
          typeof credentials?.email !== 'string' ||
          typeof credentials.password !== 'string'
      ) {
        sendJson(400, { message: 'Vui lòng nhập email và mật khẩu.' })
        return
      }

      const email = credentials.email.trim().toLowerCase()
      const password = credentials.password
      const name = typeof credentials.name === 'string' ? credentials.name.trim() : ''

      if (
          isRegister &&
          (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8)
      ) {
        sendJson(400, {
          message: 'Nhập họ tên, email hợp lệ và mật khẩu ít nhất 8 ký tự.',
        })
        return
      }

      try {
        const users = readUsers()
        const existingUser = users.find((user) => user.email === email)

        if (isRegister) {
          if (existingUser) {
            sendJson(409, { message: 'Email này đã được đăng ký.' })
            return
          }

          const id = Math.max(0, ...users.map((user) => user.id)) + 1
          const user = createDemoUser(id, name, email, password)
          saveUsers([...users, user])
          sendJson(201, { id: user.id, name: user.name, email: user.email })
          return
        }

        if (!existingUser) {
          sendJson(401, { message: 'Email hoặc mật khẩu không đúng.' })
          return
        }

        const expected = Buffer.from(existingUser.passwordHash, 'hex')
        const actual = scryptSync(password, existingUser.salt, 64)

        if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
          sendJson(401, { message: 'Email hoặc mật khẩu không đúng.' })
          return
        }

        sendJson(200, {
          id: existingUser.id,
          name: existingUser.name,
          email: existingUser.email,
          avatar: existingUser.avatar
              ?? (existingUser.id === 1 ? demoAvatar : undefined),
        })
      } catch (error) {
        console.error('Lỗi xử lý users.json:', error)
        sendJson(500, { message: 'Không thể xử lý tài khoản lúc này.' })
      }
    })
  },
}


export default defineConfig({
  plugins: [
    react(),
    laodongRssProxy,
    laodongArticleProxy,
    geminiArticleProxy,
    viettelTtsProxy,
    viettelSttProxy,
    fakeAuthApi
  ],

  server: {
    proxy: {
      '/api/laodong': {
        target: 'https://laodong.vn',
        changeOrigin: true,
        followRedirects: true,

        rewrite: (path) => {
          return path.replace(/^\/api\/laodong/, '')
        }
      }
    }
  }
})

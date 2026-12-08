import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { serveArticle } from './server/article.ts'
import { serveRequest } from './server/viteRequest.ts'
import { countArticleView, incrementRedisView } from './server/articleViews.ts'
import { readRss } from './server/rss.ts'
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
      const path = new URL(req.url ?? '/', 'http://localhost').pathname
      const match = path.match(/^\/api\/laodong\/rss\/([a-z0-9-]+)\.rss$/)

      if (!match) {
        next()
        return
      }

      try {
        const xml = await readRss(match[1])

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

const newsApi: Plugin = {
  name: 'news-api',
  configureServer(server) {
    const localViews = new Map<string, number>()
    const env = loadEnv(server.config.mode, server.config.root, '')
    server.middlewares.use((req, res, next) => {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost')
      switch (pathname) {
        case '/api/article-views':
          return serveRequest(req, res, request => countArticleView(request, async id => {
            if (env.UPSTASH_REDIS_REST_URL || env.UPSTASH_REDIS_REST_TOKEN) {
              return incrementRedisView(id, env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN)
            }
            const count = (localViews.get(id) ?? 0) + 1
            localViews.set(id, count)
            return count
          }))
        case '/api/laodong/article':
          return serveArticle(req, res)
        case '/api/laodong/doc-nhieu':
          return serveArticle(req, res, true)
        case '/api/ai/article':
          return serveRequest(req, res, request => handleArticleAiRequest(request, env.GEMINI_API_KEY, env.GEMINI_MODEL))
        case '/api/ai/search-keyword':
          return serveRequest(req, res, request =>
            handleSearchKeywordRequest(request, env.GEMINI_API_KEY, env.GEMINI_SEARCH_MODEL || env.GEMINI_MODEL)
          )
        case '/api/tts':
          return serveRequest(req, res, request => handleViettelTtsRequest(request, env.VIETTEL_AI_TOKEN))
        case '/api/stt':
          return serveRequest(req, res, request => handleViettelSttRequest(request, env.VIETTEL_STT_TOKEN || env.VIETTEL_AI_TOKEN))
        default:
          next()
      }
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
  }
}

export default defineConfig({
  plugins: [
    react(),
    laodongRssProxy,
    newsApi,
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

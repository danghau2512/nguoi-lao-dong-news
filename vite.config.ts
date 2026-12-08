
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

export default defineConfig({
  plugins: [
    react(),
    laodongRssProxy,
    newsApi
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

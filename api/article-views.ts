import { countArticleView, incrementRedisView } from '../server/articleViews.ts'

export function POST(request: Request) {
    return countArticleView(request, id => incrementRedisView(id,
        process.env.UPSTASH_REDIS_REST_URL, process.env.UPSTASH_REDIS_REST_TOKEN))
}

import { useEffect, useMemo } from 'react'
import { useDispatch } from 'react-redux'
import { fetchNewsByCategory } from '../store/newsSlice'
import type { AppDispatch } from '../store/store'
import type { NewsArticle } from '../types/news'
import { useCategoryNews } from './useCategoryNews'

const FEED_SLUG = 'home'
const HEADLINE_LIMIT = 10
const REFRESH_INTERVAL = 5 * 60 * 1000

type LatestNewsOptions = {
    refresh?: boolean
}

export function useLatestNewsFeed({ refresh = true }: LatestNewsOptions = {}) {
    const { articles, status, error, retry } = useCategoryNews(FEED_SLUG)
    const dispatch = useDispatch<AppDispatch>()

    useEffect(() => {
        if (!refresh) {
            return
        }

        const timer = window.setInterval(() => {
            if (!document.hidden) {
                void dispatch(fetchNewsByCategory(FEED_SLUG))
            }
        }, REFRESH_INTERVAL)

        return () => window.clearInterval(timer)
    }, [dispatch, refresh])

    const headlines = useMemo(() => {
        const newestFirst = articles
            .map((article) => ({
                article,
                timestamp: Date.parse(article.publishedAt ?? '') || 0,
            }))
            .sort((first, second) => second.timestamp - first.timestamp)

        const uniqueArticles = new Map<string, NewsArticle>()

        for (const { article } of newestFirst) {
            if (!/^https:\/\/laodong\.vn\/[^?#]+\.ldo(?:[?#]|$)/.test(article.sourceUrl)) {
                continue
            }

            if (!uniqueArticles.has(article.id)) {
                uniqueArticles.set(article.id, article)
            }
        }

        return [...uniqueArticles.values()]
    }, [articles])

    return { articles: headlines, status, error, retry }
}

export function useLatestNews(options?: LatestNewsOptions) {
    return useLatestNewsFeed(options).articles.slice(0, HEADLINE_LIMIT)
}

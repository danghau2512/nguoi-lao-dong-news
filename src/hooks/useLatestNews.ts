import { useEffect, useMemo } from 'react'
import { useDispatch } from 'react-redux'
import { fetchNewsByCategory } from '../store/newsSlice'
import type { AppDispatch } from '../store/store'
import type { NewsArticle } from '../types/news'
import { useCategoryNews } from './useCategoryNews'

const FEED_SLUG = 'home'
const HEADLINE_LIMIT = 10
const REFRESH_INTERVAL = 5 * 60 * 1000

export function useLatestNews() {
    const { articles } = useCategoryNews(FEED_SLUG)
    const dispatch = useDispatch<AppDispatch>()

    useEffect(() => {
        const timer = window.setInterval(() => {
            if (!document.hidden) {
                void dispatch(fetchNewsByCategory(FEED_SLUG))
            }
        }, REFRESH_INTERVAL)

        return () => window.clearInterval(timer)
    }, [dispatch])

    return useMemo(() => {
        const newestFirst = articles
            .map((article) => ({
                article,
                timestamp: Date.parse(article.publishedAt ?? '') || 0,
            }))
            .sort((first, second) => second.timestamp - first.timestamp)

        const headlines = new Map<string, NewsArticle>()

        for (const { article } of newestFirst) {
            if (!/^https:\/\/laodong\.vn\/[^?#]+\.ldo(?:[?#]|$)/.test(article.sourceUrl)) {
                continue
            }

            if (!headlines.has(article.id)) {
                headlines.set(article.id, article)
            }

            if (headlines.size === HEADLINE_LIMIT) {
                break
            }
        }

        return [...headlines.values()]
    }, [articles])
}
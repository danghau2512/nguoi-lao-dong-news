import { mockNews } from '../data/mockNews'
import type { NewsArticle } from '../types/news'

type SampleArticle = NewsArticle & {
    paragraphs?: string[]
    popular?: boolean
}

let request: Promise<SampleArticle[]> | undefined

export function getNews() {
    request ??= fetch(import.meta.env.BASE_URL + 'data/news.json')
        .then(async (response) => {
            if (!response.ok) throw new Error('Không tải được dữ liệu tin mẫu.')
            const items: SampleArticle[] = await response.json()
            return [...items, ...mockNews]
        })
        .catch((error) => {
            request = undefined
            throw error
        })
    return request
}

export async function getNewsByCategory(categorySlug: string) {
    const articles = await getNews()
    return categorySlug === 'home'
        ? articles
        : articles.filter((article) => article.categorySlug === categorySlug)
}

export async function getPopularNews() {
    const articles = await getNews()
    return articles.filter((article) => article.popular)
}

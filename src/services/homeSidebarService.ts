import type { NewsArticle } from '../types/news'
import { fetchArticleHtml } from './articleService'

const SOURCE_ORIGIN = 'https://laodong.vn'
const POPULAR_LIMIT = 5

function readHttpsUrl(value: string | null | undefined): URL | null {
    if (!value?.trim()) {
        return null
    }

    try {
        const url = new URL(value, SOURCE_ORIGIN)
        return url.protocol === 'https:' && !url.username && !url.password ? url : null
    } catch {
        return null
    }
}

function readPublisherMedia(value: string | null | undefined) {
    const url = readHttpsUrl(value)
    if (url && (url.hostname === 'laodong.vn' || url.hostname.endsWith('.laodong.vn'))) {
        return url
    }

    return null
}

export async function fetchPopularArticles(signal: AbortSignal): Promise<NewsArticle[]> {
    const response = await fetch('/api/laodong/doc-nhieu', { signal })

    if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) {
        throw new Error('Không tải được danh sách Đọc nhiều.')
    }

    const html = await response.text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const articles = new Map<string, NewsArticle>()

    for (const item of doc.querySelectorAll('.doc-nhieu-articles article')) {
        const link = item.querySelector('a.link-title')
        const title = link?.textContent?.trim()
        const url = readHttpsUrl(link?.getAttribute('href'))
        const id = url?.pathname.match(/-(\d+)\.ldo$/)?.[1]

        if (!title || !url || url.origin !== SOURCE_ORIGIN || !id || articles.has(id)) {
            continue
        }

        const image = item.querySelector('img')
        const imageUrl = readPublisherMedia(image?.getAttribute('data-src') ?? image?.getAttribute('src'))

        articles.set(id, {
            id,
            title,
            sourceUrl: url.href,
            categorySlug: url.pathname.split('/')[1],
            description: item.querySelector('.chapeau')?.textContent?.trim() ?? '',
            imageUrl: imageUrl?.href,
        })

        if (articles.size === POPULAR_LIMIT) {
            break
        }
    }

    return [...articles.values()]
}

export async function fetchArticleVideo(article: NewsArticle): Promise<string | null> {
    const html = await fetchArticleHtml(article.sourceUrl)
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const video = doc.getElementById('video-' + article.id)
    const source = video?.querySelector('source[type="video/mp4"]')?.getAttribute('src')
    const url = readPublisherMedia(source)

    return url?.pathname.toLowerCase().endsWith('.mp4') ? url.href : null
}

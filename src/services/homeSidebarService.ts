import type { NewsArticle } from '../types/news'
import { fetchArticleHtml } from './articleService'
import { readArticleVideoUrl } from './articleMedia'
import { readHttpsUrl, readPublisherMedia } from './publisherUrls'

const SOURCE_ORIGIN = 'https://laodong.vn'
const POPULAR_LIMIT = 5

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
    return readArticleVideoUrl(doc, article.id)
}

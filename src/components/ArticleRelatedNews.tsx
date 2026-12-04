import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { rssFeeds } from '../constants/rssFeeds'
import { useCategoryNews } from '../hooks/useCategoryNews'
import type { RootState } from '../store/store'
import type { NewsArticle } from '../types/news'

function RelatedNewsList({ categorySlug, currentPath }: {
    categorySlug: string
    currentPath: string
}) {
    const { articles, status, retry } = useCategoryNews(categorySlug)
    const related: NewsArticle[] = []
    const seenPaths = new Set([currentPath])

    for (const article of articles) {
        let url: URL
        try {
            url = new URL(article.sourceUrl)
        } catch {
            continue
        }

        if (
            url.origin !== 'https://laodong.vn' ||
            url.username || url.password ||
            !url.pathname.endsWith('.ldo') ||
            seenPaths.has(url.pathname)
        ) {
            continue
        }

        seenPaths.add(url.pathname)
        related.push(article)
        if (related.length === 5) break
    }

    if (status === 'succeeded' && related.length === 0) return null

    return (
        <aside className="article-related" aria-labelledby="article-related-title">
            <h2 id="article-related-title">Tin liên quan</h2>

            {related.length > 0 ? (
                <ul>
                    {related.map((article) => {
                        const params = new URLSearchParams({ url: article.sourceUrl })
                        const path = '/bai-viet/' + encodeURIComponent(article.id) + '?' + params

                        return (
                            <li key={article.sourceUrl}>
                                <Link to={path}>
                                    {article.imageUrl && <img src={article.imageUrl} alt="" loading="lazy" />}
                                    <span>{article.title}</span>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            ) : status === 'failed' ? (
                <>
                    <p role="status">Không tải được tin liên quan.</p>
                    <button type="button" onClick={retry}>Thử lại</button>
                </>
            ) : (
                <p role="status">Đang tải tin liên quan…</p>
            )}
        </aside>
    )
}

export default function ArticleRelatedNews({ sourceUrl }: { sourceUrl: string }) {
    const { pathname } = new URL(sourceUrl)
    const categorySlug = pathname.split('/')[1]
    const feed = useSelector((state: RootState) =>
        rssFeeds.find((item) => item.categorySlug === categorySlug) ??
        rssFeeds.find((item) =>
            state.news.byCategory[item.categorySlug]?.articles.some(
                (article) => article.sourceUrl === sourceUrl
            )
        )
    )

    return feed
        ? <RelatedNewsList categorySlug={feed.categorySlug} currentPath={pathname} />
        : null
}

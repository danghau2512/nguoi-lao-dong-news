import { Link } from 'react-router-dom'
import { useLatestNews } from '../hooks/useLatestNews'
import type { NewsArticle } from '../types/news'
import './LatestNewsTicker.css'

type HeadlineListProps = {
    articles: NewsArticle[]
    duplicate?: boolean
}

function HeadlineList({ articles, duplicate = false }: HeadlineListProps) {
    return (
        <ul
            className={duplicate
                ? 'latest-news-ticker__list latest-news-ticker__list--duplicate'
                : 'latest-news-ticker__list'}
            aria-hidden={duplicate || undefined}
        >
            {articles.map((article) => {
                const query = new URLSearchParams({ url: article.sourceUrl })
                const articlePath = `/bai-viet/${encodeURIComponent(article.id)}?${query}`

                return (
                    <li key={article.id} className="latest-news-ticker__item">
                        <Link to={articlePath} tabIndex={duplicate ? -1 : undefined}>
                            {article.title}
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}

export default function LatestNewsTicker() {
    const articles = useLatestNews()

    if (articles.length === 0) {
        return null
    }

    const isScrolling = articles.length > 1

    return (
        <section className="latest-news-ticker" aria-label="Tin mới từ Báo Lao Động">
            <span className="latest-news-ticker__label">TIN MỚI</span>

            <div
                className="latest-news-ticker__viewport"
                data-scrolling={isScrolling}
            >
                <div className="latest-news-ticker__track">
                    <HeadlineList articles={articles} />
                    {isScrolling && <HeadlineList articles={articles} duplicate />}
                </div>
            </div>
        </section>
    )
}
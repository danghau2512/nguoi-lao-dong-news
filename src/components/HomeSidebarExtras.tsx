import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import { useCategoryNews } from '../hooks/useCategoryNews'
import { fetchArticleVideo, fetchPopularArticles } from '../services/homeSidebarService'
import type { NewsArticle } from '../types/news'
import NewsCard from './NewsCard'

function FeaturedVideo({ article }: { article: NewsArticle }) {
    const [videoUrl, setVideoUrl] = useState<string | null>(null)

    useEffect(() => {
        let current = true
        fetchArticleVideo(article)
            .then((url) => {
                if (current) {
                    setVideoUrl(url)
                }
            })
            .catch(() => {
                if (current) {
                    setVideoUrl(null)
                }
            })

        return () => {
            current = false
        }
    }, [article])

    return (
        <section className="home-page-panel" aria-labelledby="home-video-title">
            <h2 id="home-video-title" className="home-page-column-title">Video nổi bật</h2>

            {videoUrl ? (
                <video
                    className="home-page-video"
                    src={videoUrl}
                    poster={article.imageUrl || undefined}
                    aria-label={article.title}
                    controls
                    playsInline
                    preload="none"
                    onError={() => setVideoUrl(null)}
                />
            ) : article.imageUrl && (
                <a
                    className="home-page-video home-page-video-preview"
                    href={article.sourceUrl}
                    aria-label={'Xem video trên Báo Lao Động: ' + article.title}
                >
                    <img src={article.imageUrl} alt="" loading="lazy" />
                    <Play size={43} aria-hidden="true" />
                </a>
            )}

            <a className="home-page-section-link" href={article.sourceUrl}>
                {article.title}
            </a>
        </section>
    )
}

export default function HomeSidebarExtras() {
    const { articles: mediaArticles } = useCategoryNews('media')
    const videoArticle = mediaArticles.find(({ sourceUrl }) =>
        /^https:\/\/laodong\.vn\/video\/[^/?#]+\.ldo(?:[?#]|$)/i.test(sourceUrl),
    )
    const [popularArticles, setPopularArticles] = useState<NewsArticle[]>([])

    useEffect(() => {
        const controller = new AbortController()

        fetchPopularArticles(controller.signal)
            .then((articles) => {
                if (!controller.signal.aborted) {
                    setPopularArticles(articles)
                }
            })
            .catch(() => {
                // The source link remains available when the list cannot be fetched.
            })

        return () => controller.abort()
    }, [])

    return (
        <>
            {videoArticle && <FeaturedVideo key={videoArticle.id} article={videoArticle} />}

            <section className="home-page-panel" aria-labelledby="home-popular-title">
                <h2 id="home-popular-title" className="home-page-column-title">Đọc nhiều nhất</h2>

                {popularArticles.length > 0 && (
                    <div className="home-page-sidebar-list">
                        {popularArticles.map((article) => <NewsCard key={article.id} {...article} />)}
                    </div>
                )}

                <a className="home-page-section-link" href="https://laodong.vn/doc-nhieu">
                    Xem danh sách trên Báo Lao Động <span aria-hidden="true">→</span>
                </a>
            </section>
        </>
    )
}

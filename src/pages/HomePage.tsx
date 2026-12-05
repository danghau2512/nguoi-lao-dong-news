import { useState } from 'react'
import { Link } from 'react-router-dom'
import HomeCategorySections from '../components/HomeCategorySections'
import HomeSidebarExtras from '../components/HomeSidebarExtras'
import NewsCard from '../components/NewsCard'
import NewsStatus from '../components/NewsStatus'
import { useCategoryNews } from '../hooks/useCategoryNews'
import { useLatestNewsFeed } from '../hooks/useLatestNews'
import './HomePage.css'

const INITIAL_FEATURED_COUNT = 6
const LOAD_MORE_COUNT = 6
const LATEST_COUNT = 8
const SPORTS_COUNT = 4
const GOLD_COUNT = 2

type FeedStatusProps = Pick<ReturnType<typeof useCategoryNews>, 'status' | 'error' | 'retry'>

function FeedStatus({ status, error, retry }: FeedStatusProps) {
    if (status === 'idle' || status === 'loading') {
        return <NewsStatus type="loading" />
    }

    if (status === 'failed') {
        return (
            <>
                <NewsStatus type="error" message={error ?? undefined} />
                <button className="home-page-button" type="button" onClick={retry}>
                    Thử lại
                </button>
            </>
        )
    }

    return <NewsStatus type="empty" />
}

export default function HomePage() {
    const featuredFeed = useCategoryNews('thoi-su')
    const latestFeed = useLatestNewsFeed({ refresh: false })
    const sportsFeed = useCategoryNews('the-thao')
    const businessFeed = useCategoryNews('kinh-doanh')
    const [visibleFeaturedCount, setVisibleFeaturedCount] = useState(INITIAL_FEATURED_COUNT)

    const visibleFeatured = featuredFeed.articles.slice(0, visibleFeaturedCount)
    const [leadArticle, ...relatedArticles] = visibleFeatured
    const initialFeaturedIds = new Set(visibleFeatured.slice(0, INITIAL_FEATURED_COUNT).map(({ id }) => id))
    const latestArticles = latestFeed.articles
        .filter(({ id }) => !initialFeaturedIds.has(id))
        .slice(0, LATEST_COUNT)

    const sportsArticles = sportsFeed.articles.slice(0, SPORTS_COUNT)
    const goldArticles = businessFeed.articles
        .filter(({ title }) => /giá vàng/iu.test(title))
        .slice(0, GOLD_COUNT)

    return (
        <div className="home-page">
            <h1 className="home-page-visually-hidden">Trang chủ Lao Động</h1>

            <div className="home-page-grid">
                <section className="home-page-featured" aria-labelledby="home-featured-title">
                    <h2 id="home-featured-title" className="home-page-visually-hidden">
                        Tin tức nổi bật
                    </h2>

                    {leadArticle ? (
                        <>
                            <div className="home-page-lead">
                                <NewsCard {...leadArticle} />
                            </div>
                            <div className="home-page-related">
                                {relatedArticles.map((article) => (
                                    <NewsCard key={article.id} {...article} />
                                ))}
                            </div>
                            {visibleFeaturedCount < featuredFeed.articles.length && (
                                <button
                                    className="home-page-button"
                                    type="button"
                                    onClick={() => setVisibleFeaturedCount((count) => count + LOAD_MORE_COUNT)}
                                >
                                    Xem thêm bài viết
                                </button>
                            )}
                        </>
                    ) : (
                        <FeedStatus {...featuredFeed} />
                    )}
                </section>

                <section className="home-page-latest" aria-labelledby="home-latest-title">
                    <h2 id="home-latest-title" className="home-page-column-title">Tin mới nhất</h2>

                    {latestArticles.length > 0 ? (
                        latestArticles.map((article) => <NewsCard key={article.id} {...article} />)
                    ) : (
                        <FeedStatus {...latestFeed} />
                    )}
                </section>

                <aside className="home-page-sidebar" aria-label="Tin nổi bật bên phải">
                    <section className="home-page-panel" aria-labelledby="home-sports-title">
                        <h2 id="home-sports-title" className="home-page-column-title">Thể thao</h2>

                        <div className="home-page-sidebar-list">
                            {sportsArticles.length > 0 ? (
                                sportsArticles.map((article) => <NewsCard key={article.id} {...article} />)
                            ) : (
                                <FeedStatus {...sportsFeed} />
                            )}
                        </div>

                        <Link className="home-page-section-link" to="/chuyen-muc/the-thao">
                            Xem thêm thể thao <span aria-hidden="true">→</span>
                        </Link>
                    </section>

                    <HomeSidebarExtras />

                    {goldArticles.length > 0 && (
                        <section className="home-page-panel" aria-labelledby="home-gold-title">
                            <h2 id="home-gold-title" className="home-page-column-title">Giá vàng</h2>
                            <div className="home-page-sidebar-list">
                                {goldArticles.map((article) => <NewsCard key={article.id} {...article} />)}
                            </div>
                        </section>
                    )}
                </aside>
            </div>

            <HomeCategorySections />
        </div>
    )
}

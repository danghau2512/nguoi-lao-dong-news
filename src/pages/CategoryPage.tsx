import { useLayoutEffect, useState } from 'react'
import { Link, useLocation, useNavigationType, useParams } from 'react-router-dom'
import { allCategories } from '../constants/categories'
import { useCategoryNews } from '../hooks/useCategoryNews'
import NewsCard from '../components/NewsCard'
import NewsStatus from '../components/NewsStatus'
import Pagination from '../components/Pagination'
import './CategoryPage.css'

const PAGE_SIZE = 10

type CategoryNewsListProps = {
    categorySlug: string
}

function CategoryNewsList({ categorySlug }: CategoryNewsListProps) {
    const { articles, status, error, retry } = useCategoryNews(categorySlug)
    const [currentPage, setCurrentPage] = useState(1)

    if (status === 'idle' || status === 'loading') {
        return <NewsStatus type="loading" />
    }

    if (status === 'failed') {
        return (
            <div className="category-page-error">
                <NewsStatus
                    type="error"
                    message={error?.trim() || 'Không thể tải tin tức.'}
                />

                <div className="category-page-retry">
                    <button
                        type="button"
                        className="category-page-retry-button"
                        onClick={retry}
                    >
                        <i
                            className="fa-solid fa-rotate-right"
                            aria-hidden="true"
                        />
                        Thử lại
                    </button>
                </div>
            </div>
        )
    }

    if (articles.length === 0) {
        return (
            <NewsStatus
                type="empty"
                title="Chuyên mục chưa có bài viết"
                message="Nguồn RSS đã được tải thành công nhưng hiện chưa có bài viết nào để hiển thị."
            />
        )
    }

    const totalPages = Math.ceil(articles.length / PAGE_SIZE)
    const validPage = Math.min(currentPage, totalPages)
    const startIndex = (validPage - 1) * PAGE_SIZE
    const endIndex = startIndex + PAGE_SIZE
    const currentArticles = articles.slice(startIndex, endIndex)

    function handlePageChange(page: number) {
        setCurrentPage(page)

        document.querySelector('.category-page-heading')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
        })
    }

    return (
        <>
            <p className="category-page-count">
                Có {articles.length} bài viết. Đang hiển thị {startIndex + 1}–
                {Math.min(endIndex, articles.length)}
            </p>

            <div className="category-page-news-list">
                {currentArticles.map((news) => (
                    <NewsCard
                        key={news.id}
                        id={news.id}
                        title={news.title}
                        description={news.description}
                        imageUrl={news.imageUrl}
                        categorySlug={news.categorySlug}
                        sourceUrl={news.sourceUrl}
                    />
                ))}
            </div>

            <Pagination
                currentPage={validPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
            />
        </>
    )
}

export default function CategoryPage() {
    const { slug } = useParams<{ slug: string }>()
    const { key, hash } = useLocation()
    const navigationType = useNavigationType()

    useLayoutEffect(() => {
        if (navigationType !== 'POP' && !hash) {
            window.scrollTo(0, 0)
        }
    }, [key, hash, navigationType])

    const category = allCategories.find((item) => item.slug === slug)

    if (category === undefined) {
        return (
            <div className="category-page">
                <h1>Không tìm thấy chuyên mục</h1>
                <p>Chuyên mục bạn yêu cầu không tồn tại.</p>
                <Link to="/">Quay lại trang chủ</Link>
            </div>
        )
    }

    const categorySourceUrl = `https://laodong.vn/${category.slug}`

    return (
        <div className="category-page">
            <div className="category-page-breadcrumb">
                <Link to="/">Trang chủ</Link>

                <i
                    className="fa-solid fa-chevron-right"
                    aria-hidden="true"
                />

                <span>{category.name}</span>
            </div>

            <div className="category-page-heading">
                <h1>{category.name}</h1>

                <p>
                    Nguồn tin: <a href={categorySourceUrl}>Báo Lao Động</a>
                </p>
            </div>

            <div className="category-page-content">
                {category.hasRss ? (
                    <CategoryNewsList
                        key={category.slug}
                        categorySlug={category.slug}
                    />
                ) : (
                    <div className="category-page-no-feed">
                        <NewsStatus
                            type="empty"
                            title="Đọc tin tại Báo Lao Động"
                            message={`Bạn có thể xem các bài mới của chuyên mục ${category.name} trên trang nguồn.`}
                        />

                        <div className="category-page-other-links">
                            <a href={categorySourceUrl}>
                                Mở chuyên mục trên Báo Lao Động
                            </a>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

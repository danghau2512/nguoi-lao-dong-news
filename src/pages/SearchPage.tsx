import { useEffect, useMemo, useState } from 'react'
import {
    Link,
    useLocation,
    useSearchParams
} from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { rssFeeds } from '../constants/rssFeeds'
import { fetchNewsByCategory } from '../store/newsSlice'
import type { AppDispatch, RootState } from '../store/store'
import { searchArticles } from '../services/newsService'
import NewsCard from '../components/NewsCard'
import NewsStatus from '../components/NewsStatus'
import Pagination from '../components/Pagination'
import './SearchPage.css'

const PAGE_SIZE = 10

export default function SearchPage() {
    const [searchParams] = useSearchParams()
    const [currentPage, setCurrentPage] = useState(1)
    const location = useLocation()

    const voiceInfo = location.state as {
        voiceTranscript?: string
        aiFailed?: boolean
    } | null

    const searchKeyword = searchParams.get('q')?.trim() ?? ''
    const dispatch = useDispatch<AppDispatch>()
    const byCategory = useSelector((state: RootState) => state.news.byCategory)
    const failedFeeds = rssFeeds.filter(feed => byCategory[feed.categorySlug]?.status === 'failed')
    const isLoading = rssFeeds.some(feed => {
        const status = byCategory[feed.categorySlug]?.status
        return !status || status === 'idle' || status === 'loading'
    })

    useEffect(() => {
        if (!searchKeyword) return
        const pending = rssFeeds.filter(feed => byCategory[feed.categorySlug]?.status === 'loading').length
        const idle = rssFeeds.filter(feed => {
            const status = byCategory[feed.categorySlug]?.status
            return !status || status === 'idle'
        })
        for (const feed of idle.slice(0, Math.max(0, 4 - pending))) {
            void dispatch(fetchNewsByCategory(feed.categorySlug))
        }
    }, [byCategory, dispatch, searchKeyword])

    function handleRetry() {
        for (const feed of failedFeeds) {
            void dispatch(fetchNewsByCategory(feed.categorySlug))
        }
    }

    useEffect(() => {
        setCurrentPage(1)
    }, [searchKeyword])

    const searchResults = useMemo(() => {
        const articles = rssFeeds.flatMap(feed => byCategory[feed.categorySlug]?.articles ?? [])
        return searchArticles(articles, searchKeyword, voiceInfo?.voiceTranscript)
    }, [byCategory, searchKeyword, voiceInfo?.voiceTranscript])

    const totalPages = Math.ceil(
        searchResults.length / PAGE_SIZE
    )

    const validPage = Math.min(
        currentPage,
        Math.max(1, totalPages)
    )

    const startIndex = (validPage - 1) * PAGE_SIZE
    const endIndex = startIndex + PAGE_SIZE

    const currentResults = searchResults.slice(
        startIndex,
        endIndex
    )

    function handlePageChange(page: number) {
        setCurrentPage(page)

        document.querySelector(
            '.search-page-heading'
        )?.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        })
    }

    return (
        <div className="search-page">
            <div className="search-page-breadcrumb">
                <Link to="/">Trang chủ</Link>

                <i
                    className="fa-solid fa-chevron-right"
                    aria-hidden="true"
                ></i>

                <span>Tìm kiếm</span>
            </div>

            <div className="search-page-heading">
                <h1>Kết quả tìm kiếm</h1>


                {searchKeyword !== '' ? (
                    <>
                        {voiceInfo?.voiceTranscript ? (
                            <p>
                                Nội dung giọng nói:
                                <strong>
                                    {' ' + voiceInfo.voiceTranscript}
                                </strong>
                            </p>
                        ) : null}

                        <p>
                            Từ khóa:
                            <strong> {searchKeyword}</strong>
                        </p>

                        {voiceInfo?.aiFailed ? (
                            <p role="status">
                                Không thể phân tích từ khóa bằng Gemini.
                                Hệ thống đang tìm kiếm bằng nội dung gốc.
                            </p>
                        ) : null}
                    </>
                ) : (
                    <p>Tìm kiếm các bài viết trên Lao Động.</p>
                )}

            </div>

            <div className="search-page-content">
                {searchKeyword === '' ? (
                    <div className="search-page-message">
                        <i
                            className="fa-solid fa-magnifying-glass"
                            aria-hidden="true"
                        ></i>

                        <h2>Chưa nhập từ khóa</h2>

                        <p>
                            Vui lòng nhập từ khóa vào thanh tìm kiếm
                            trên Header hoặc Footer.
                        </p>
                    </div>
                ) : isLoading && searchResults.length === 0 ? (
                    <NewsStatus type="loading" />
                ) : failedFeeds.length === rssFeeds.length && !searchResults.length ? (
                    <div className="search-page-error">
                        <NewsStatus
                            type="error"
                            message="Không thể tải dữ liệu từ các nguồn RSS."
                        />

                        <div className="search-page-retry">
                            <button
                                type="button"
                                className="search-page-retry-button"
                                onClick={handleRetry}
                            >
                                <i
                                    className="fa-solid fa-rotate-right"
                                    aria-hidden="true"
                                ></i>

                                Thử lại
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {failedFeeds.length > 0 ? (
                            <div
                                className="search-page-warning"
                                role="alert"
                            >
                                <div className="search-page-warning-content">
                                    <i
                                        className="fa-solid fa-triangle-exclamation"
                                        aria-hidden="true"
                                    ></i>

                                    <div>
                                        <h2>
                                            Không thể tải {failedFeeds.length} nguồn RSS
                                        </h2>

                                        <p>
                                            Kết quả tìm kiếm có thể chưa được
                                            cập nhật đầy đủ. Bạn có thể thử
                                            tải lại nguồn RSS bị lỗi.
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    className="search-page-retry-button"
                                    onClick={handleRetry}
                                >
                                    <i
                                        className="fa-solid fa-rotate-right"
                                        aria-hidden="true"
                                    ></i>

                                    Thử lại
                                </button>
                            </div>
                        ) : null}

                        <p className="search-page-count">
                            {isLoading ? 'Đang tìm thêm… Đã tìm thấy' : 'Tìm thấy'} {searchResults.length} bài viết
                            phù hợp với từ khóa
                            <strong> "{searchKeyword}"</strong>

                            {searchResults.length > 0 ? (
                                <>
                                    . Đang hiển thị {startIndex + 1}–
                                    {Math.min(endIndex, searchResults.length)}
                                </>
                            ) : null}
                        </p>

                        {searchResults.length > 0 ? (
                            <>
                                <div className="search-page-news-list">
                                    {currentResults.map((news) => (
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
                        ) : (
                            <NewsStatus
                                type="empty"
                                title="Không tìm thấy bài viết"
                                message="Không có bài viết nào phù hợp với từ khóa bạn đã nhập trong dữ liệu hiện có."
                            />
                        )}
                    </>
                )}
            </div>
        </div>
    )
}

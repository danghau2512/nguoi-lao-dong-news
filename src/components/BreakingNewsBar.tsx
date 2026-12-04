import { useEffect, useState } from 'react'
import { CircleAlert, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLatestNews } from '../hooks/useLatestNews'
import { formatPublishedTime } from '../utils/newsTime'
import './BreakingNewsBar.css'

const SLIDE_LIMIT = 3
const ROTATE_INTERVAL = 3500

export default function BreakingNewsBar() {
    const articles = useLatestNews({ refresh: false }).slice(0, SLIDE_LIMIT)
    const [slide, setSlide] = useState(0)
    const [closed, setClosed] = useState(false)
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    const count = articles.length

    useEffect(() => {
        if (closed || hovered || focused || count < 2) {
            return
        }

        const timer = window.setTimeout(() => {
            setSlide((current) => (current + 1) % count)
        }, ROTATE_INTERVAL)

        return () => window.clearTimeout(timer)
    }, [closed, count, focused, hovered, slide])

    if (closed || count === 0) {
        return null
    }

    const activeIndex = slide % count
    const activeArticle = articles[activeIndex]
    const query = new URLSearchParams({ url: activeArticle.sourceUrl })
    const articlePath = `/bai-viet/${encodeURIComponent(activeArticle.id)}?${query}`
    const publishedTime = formatPublishedTime(activeArticle.publishedAt)

    return (
        <section
            className="breaking-news"
            aria-label="Tin nóng"
            onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') {
                    setHovered(true)
                }
            }}
            onPointerLeave={() => setHovered(false)}
            onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                    setFocused(false)
                }
            }}
        >
            <div className="breaking-news__label">
                <CircleAlert size={22} aria-hidden />
                <span>TIN NÓNG</span>
            </div>

            <div className="breaking-news__story">
                <Link className="breaking-news__title" to={articlePath}>
                    {activeArticle.title}
                </Link>
                {publishedTime && (
                    <time className="breaking-news__time" dateTime={publishedTime.dateTime}>
                        {publishedTime.label}
                    </time>
                )}
            </div>

            <div className="breaking-news__actions">
                {count > 1 && (
                    <div className="breaking-news__dots" role="group" aria-label="Chọn tin nóng">
                        {articles.map((article, index) => (
                            <button
                                key={article.id}
                                type="button"
                                className="breaking-news__dot"
                                aria-label={`Xem tin nóng ${index + 1}`}
                                aria-current={index === activeIndex ? 'true' : undefined}
                                onClick={() => setSlide(index)}
                            />
                        ))}
                    </div>
                )}

                <button
                    type="button"
                    className="breaking-news__close"
                    aria-label="Đóng thanh tin nóng"
                    onClick={() => setClosed(true)}
                >
                    <X size={18} aria-hidden />
                </button>
            </div>
        </section>
    )
}

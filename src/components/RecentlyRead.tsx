import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import logo from '../assets/logo/ldo_red.png'
import { getReadingHistory } from '../services/personalStorage'
import type { RootState } from '../store/store'

export default function RecentlyRead({ userId, sourceUrl }: { userId: number | null, sourceUrl: string }) {
    const feeds = useSelector((state: RootState) => state.news.byCategory)
    const recent = useMemo(() => {
        const seen = new Set([sourceUrl.split(/[?#]/)[0]])
        return getReadingHistory(userId).filter((article) => {
            const url = article.sourceUrl.split(/[?#]/)[0]
            if (seen.has(url)) return false
            seen.add(url)
            return true
        }).slice(0, 5)
    }, [userId, sourceUrl])

    const articles = Object.values(feeds).flatMap((feed) => feed?.articles ?? [])

    return (
        <aside className="article-related" aria-labelledby="recently-read-title">
            <h2 id="recently-read-title">Đã đọc gần đây</h2>
            {recent.length === 0 ? <p>Bạn chưa đọc bài nào khác.</p> : (
                <ul>
                    {recent.map(({ sourceUrl, title }) => {
                        const url = sourceUrl.split(/[?#]/)[0]
                        const image = articles.find((item) => item.sourceUrl.split(/[?#]/)[0] === url && item.imageUrl)?.imageUrl
                        const id = url.match(/-(\d+)\.ldo$/)?.[1] ?? 'nguon'
                        const params = new URLSearchParams({ url: sourceUrl })
                        return (
                            <li key={sourceUrl}>
                                <Link to={`/bai-viet/${id}?${params}`}>
                                    <img src={image || logo} alt="" loading="lazy"
                                        style={image ? undefined : { objectFit: 'contain' }}
                                        onError={({ currentTarget }) => {
                                            currentTarget.style.objectFit = 'contain'
                                            if (currentTarget.getAttribute('src') !== logo) currentTarget.src = logo
                                        }}
                                    />
                                    <span>{title}</span>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            )}
        </aside>
    )
}

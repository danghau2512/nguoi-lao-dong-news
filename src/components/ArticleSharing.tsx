import { useEffect, useRef, useState } from 'react'
import { Link2, Eye } from 'lucide-react'

export function ArticleViews({ sourceUrl }: { sourceUrl: string }) {
    const id = new URL(sourceUrl).pathname.match(/-(\d+)\.ldo$/)?.[1]
    const pending = useRef<{ id: string, result: Promise<number> } | null>(null)
    const [views, setViews] = useState<number | null>(null)
    useEffect(() => {
        if (!id) return
        let active = true
        if (pending.current?.id !== id) {
            const result = fetch('/api/article-views?id=' + id, { method: 'POST' })
                .then(async response => {
                    if (!response.ok) throw new Error('Counter unavailable')
                    return (await response.json()).views as number
                })
            pending.current = { id, result }
        }
        pending.current.result.then(count => {
            if (active) setViews(count)
        }).catch(() => { if (active) setViews(null) })
        return () => { active = false }
    }, [id])

    return (
        <span><Eye size={16} aria-hidden="true" />
                    {views === null ? 'Lượt xem: —' : views.toLocaleString('vi-VN') + ' lượt xem'}
                </span>
    )
}

export default function ArticleSharing({ sourceUrl, title }: { sourceUrl: string, title: string }) {
    const shareUrl = new URL(window.location.pathname, window.location.origin)
    shareUrl.searchParams.set('url', sourceUrl)
    const link = import.meta.env.DEV ? sourceUrl : shareUrl.href
    const [message, setMessage] = useState('')
    const [manualCopy, setManualCopy] = useState('')

    async function copyLink(value: string) {
        try {
            await navigator.clipboard.writeText(value)
            setManualCopy('')
            setMessage('Đã sao chép liên kết bài viết.')
        } catch {
            setManualCopy(value)
            setMessage('Chọn và sao chép liên kết bên dưới.')
        }
    }

    return (
        <div className="article-sharing" role="group" aria-label={`Chia sẻ bài: ${title}`}>
            <div className="article-toolbar__actions">
                <span>Chia sẻ:</span>
                <a href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(sourceUrl)}
                   target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-facebook" aria-hidden="true" /> Facebook</a>
                <button type="button" onClick={() => copyLink(link)}><Link2 size={16} aria-hidden="true" /> Copy link</button>
            </div>
            <div role="status">{message}</div>
            {manualCopy && <input aria-label="Liên kết bài viết" value={manualCopy} readOnly onFocus={event => event.target.select()} />}
        </div>
    )
}

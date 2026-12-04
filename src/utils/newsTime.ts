const relativeTime = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' })

export function formatPublishedTime(publishedAt?: string) {
    const timestamp = Date.parse(publishedAt ?? '')

    if (!Number.isFinite(timestamp)) {
        return null
    }

    const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000))

    let label = 'Vừa xong'

    if (minutes >= 1440) {
        label = relativeTime.format(-Math.floor(minutes / 1440), 'day')
    } else if (minutes >= 60) {
        label = relativeTime.format(-Math.floor(minutes / 60), 'hour')
    } else if (minutes > 0) {
        label = relativeTime.format(-minutes, 'minute')
    }

    return { label, dateTime: new Date(timestamp).toISOString() }
}

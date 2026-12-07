const SOURCE_ORIGIN = 'https://laodong.vn'

export function readHttpsUrl(value: string | null | undefined): URL | null {
    if (!value?.trim()) return null

    try {
        const url = new URL(value, SOURCE_ORIGIN)
        return url.protocol === 'https:' && !url.username && !url.password ? url : null
    } catch {
        return null
    }
}

export function readPublisherMedia(value: string | null | undefined) {
    const url = readHttpsUrl(value)
    if (url && (url.hostname === 'laodong.vn' || url.hostname.endsWith('.laodong.vn'))) {
        return url
    }

    return null
}

export function readArticleVideoUrl(doc: Document, articleId: string): string | null {
    const video = doc.getElementById('video-' + articleId)
    const source = video?.querySelector('source[type="video/mp4"]')?.getAttribute('src')
    const url = readPublisherMedia(source)
    return url?.pathname.toLowerCase().endsWith('.mp4') ? url.href : null
}

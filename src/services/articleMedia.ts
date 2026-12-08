import { readPublisherMedia } from './publisherUrls'

export function readArticleVideoUrl(doc: Document, articleId: string): string | null {
    const video = doc.getElementById('video-' + articleId)
    const source = video?.querySelector('source[type="video/mp4"]')?.getAttribute('src')
    const url = readPublisherMedia(source)
    return url?.pathname.toLowerCase().endsWith('.mp4') ? url.href : null
}

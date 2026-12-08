import { load } from 'cheerio'
import { isPublisherUrl, readArticleHtml } from '../server/article.ts'
import { readPublisherMedia } from '../src/services/publisherUrls.ts'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const id = url.searchParams.get('articleId')
  const source = URL.parse(url.searchParams.get('url') ?? '')

  if (!id || !source || !isPublisherUrl(source) || !source.pathname.endsWith('.ldo')) {
    return new Response('Không tìm thấy bài viết.', { status: 404 })
  }

  source.hash = ''
  const articleUrl = new URL('/bai-viet/' + encodeURIComponent(id), url.origin)
  articleUrl.searchParams.set('url', source.href)

  try {
    const article = load(await readArticleHtml(source))
    const title = article('meta[property="og:title"]').attr('content')?.trim() || article('title').text().trim()
    const description = article('meta[property="og:description"]').attr('content')?.trim()
      || article('meta[name="description"]').attr('content')?.trim()
    const image = readPublisherMedia(article('meta[property="og:image"]').attr('content'))

    const page = load('<!doctype html><html lang="vi"><head><meta charset="utf-8"><title></title></head><body><a></a></body></html>')
    const articleTitle = title || 'Bài viết trên Góc Tin'
    page('title').text(articleTitle)
    page('a').attr('href', articleUrl.href).text(articleTitle)
    const tags = {
      'og:type': 'article',
      'og:site_name': 'Góc Tin',
      'og:url': articleUrl.href,
      'og:title': articleTitle,
      'og:description': description,
      'og:image': image?.href,
    }
    for (const [property, content] of Object.entries(tags)) {
      if (content) page('head').append(page('<meta>').attr({ property, content }))
    }

    return new Response(page.html(), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('Lỗi tải thẻ chia sẻ bài viết:', error)
    return new Response('Không lấy được thông tin bài viết.', { status: 502 })
  }
}
